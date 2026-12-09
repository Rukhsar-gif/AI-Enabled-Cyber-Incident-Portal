package com.threatmgmt.service;

import com.threatmgmt.dto.RegisterRequest;
import com.threatmgmt.exception.ResourceNotFoundException;
import com.threatmgmt.model.User;
import com.threatmgmt.repository.AnalystWorkloadProjection;
import com.threatmgmt.repository.IncidentRepository;
import com.threatmgmt.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService implements UserDetailsService {

    private final UserRepository userRepository;
    private final IncidentRepository incidentRepository;
    private final PasswordEncoder passwordEncoder;

    // Load user details directly from the database.
    // Caching is intentionally disabled to avoid stale credentials.
    @Override
    public UserDetails loadUserByUsername(String usernameOrEmail)
            throws UsernameNotFoundException {

        log.debug("Loading user directly from database: {}", usernameOrEmail);

        User user = userRepository.findByUsername(usernameOrEmail)
                .or(() -> userRepository.findByEmail(usernameOrEmail))
                .orElseThrow(() -> new UsernameNotFoundException(
                        "User not found with username or email: " + usernameOrEmail
                ));

        String encodedPassword = user.getPassword();

        if (encodedPassword == null || encodedPassword.isBlank()) {
            log.error(
                    "Stored password is empty for user: {}",
                    user.getUsername()
            );

            throw new IllegalStateException(
                    "Stored password is missing for this user."
            );
        }

        Set<String> allRoles = new HashSet<>(
                user.getRoles() != null
                        ? user.getRoles()
                        : List.of("ROLE_USER")
        );

        // SUPER_ADMIN inherits ADMIN and ANALYST permissions.
        if (allRoles.contains("ROLE_SUPER_ADMIN")) {
            allRoles.add("ROLE_ADMIN");
            allRoles.add("ROLE_ANALYST");
        }

        // ADMIN inherits ANALYST permissions.
        if (allRoles.contains("ROLE_ADMIN")) {
            allRoles.add("ROLE_ANALYST");
        }

        // Every authenticated account can act as a regular reporting user.
        allRoles.add("ROLE_USER");

        List<SimpleGrantedAuthority> authorities = allRoles.stream()
                .map(SimpleGrantedAuthority::new)
                .toList();

        log.debug(
                "User loaded successfully: {}, password hash length: {}",
                user.getUsername(),
                encodedPassword.length()
        );

        return new org.springframework.security.core.userdetails.User(
                user.getUsername(),
                encodedPassword,
                authorities
        );
    }

    // Public registration: every new account is a regular reporting USER.
    // Analyst/Admin rights can only be granted by an administrator.
    @CacheEvict(value = "userDetails", allEntries = true)
    public User registerUser(RegisterRequest request) {

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException(
                    "Username already exists: " + request.getUsername()
            );
        }

        if (request.getEmail() != null
                && userRepository.existsByEmail(request.getEmail())) {

            throw new IllegalArgumentException(
                    "Email already registered: " + request.getEmail()
            );
        }

        // Never trust the role supplied by a public registration request.
        User user = User.builder()
                .username(request.getUsername())
                .password(passwordEncoder.encode(request.getPassword()))
                .email(request.getEmail())
                .fullName(request.getFullName())
                .roles(new ArrayList<>(List.of("ROLE_USER")))
                .createdAt(LocalDateTime.now())
                .build();

        User saved = userRepository.save(user);

        log.info(
                "Registered new user account: {}",
                saved.getUsername()
        );

        return saved;
    }

    // Find user by username or email.
    public User findByUsername(String usernameOrEmail) {

        return userRepository.findByUsername(usernameOrEmail)
                .or(() -> userRepository.findByEmail(usernameOrEmail))
                .orElseThrow(() -> new UsernameNotFoundException(
                        "User not found with username or email: " + usernameOrEmail
                ));
    }

    // Get all registered users.
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    // Update user role.
    @Transactional
    @CacheEvict(value = "userDetails", allEntries = true)
    public User updateUserRole(String userId, String role) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("User", "id", userId)
                );

        if (role == null || role.isBlank()) {
            throw new IllegalArgumentException("Role cannot be empty");
        }

        String normalizedRole = role.trim()
                .toUpperCase(Locale.ROOT);

        if (normalizedRole.startsWith("ROLE_")) {
            normalizedRole = normalizedRole.substring(5);
        }

        // USER, ANALYST and ADMIN can be assigned here.
        if (!Set.of("USER", "ANALYST", "ADMIN").contains(normalizedRole)) {
            throw new IllegalArgumentException("Invalid user role");
        }

        String formattedRole = "ROLE_" + normalizedRole;

        // Update the existing Hibernate-managed collection.
        if (user.getRoles() == null) {
            user.setRoles(new ArrayList<>());
        } else {
            user.getRoles().clear();
        }

        user.getRoles().add(formattedRole);

        User updated = userRepository.save(user);

        log.info(
                "Updated role for user: {} to {}",
                updated.getUsername(),
                formattedRole
        );

        return updated;
    }

    // Get analyst workload statistics.
    public List<Map<String, Object>> getAnalystWorkloads() {

        List<User> users = userRepository.findAll();

        Map<String, AnalystWorkloadProjection> stats =
                incidentRepository.findWorkloadAggregates()
                        .stream()
                        .collect(Collectors.toMap(
                                AnalystWorkloadProjection::getUsername,
                                Function.identity()
                        ));

        List<Map<String, Object>> result = new ArrayList<>();

        for (User user : users) {

            AnalystWorkloadProjection projection =
                    stats.get(user.getUsername());

            long assigned = projection != null
                    ? projection.getTotalAssigned()
                    : 0L;

            long openAssigned = projection != null
                    ? projection.getActiveAssigned()
                    : 0L;

            Map<String, Object> map = new HashMap<>();

            map.put("id", user.getId());
            map.put("username", user.getUsername());

            map.put(
                    "fullName",
                    user.getFullName() != null
                            ? user.getFullName()
                            : user.getUsername()
            );

            map.put("email", user.getEmail());
            map.put("roles", user.getRoles());
            map.put("totalAssigned", assigned);
            map.put("activeAssigned", openAssigned);

            result.add(map);
        }

        return result;
    }

    // Create an account with an explicit role. Used only by trusted internal
    // code (data seeder / bootstrap admin), never by a public endpoint.
    @CacheEvict(value = "userDetails", allEntries = true)
    public User createAccountWithRole(
            String username,
            String rawPassword,
            String email,
            String fullName,
            String role
    ) {
        if (userRepository.existsByUsername(username)) {
            return userRepository.findByUsername(username).orElseThrow();
        }

        User user = User.builder()
                .username(username)
                .password(passwordEncoder.encode(rawPassword))
                .email(email)
                .fullName(fullName)
                .roles(new ArrayList<>(List.of("ROLE_" + role)))
                .createdAt(LocalDateTime.now())
                .build();

        return userRepository.save(user);
    }
}
