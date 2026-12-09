
package com.threatmgmt.config;

import com.threatmgmt.security.JwtUtil;
import com.threatmgmt.service.UserService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.PermissionEvaluator;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
@Slf4j
public class JwtStompChannelInterceptor implements ChannelInterceptor {

    private final JwtUtil jwtUtil;
    private final UserService userService;
    private final PermissionEvaluator permissionEvaluator;

    private static final Pattern INCIDENT_TOPIC_PATTERN =
            Pattern.compile("^/topic/incidents/([A-Za-z0-9-]{1,64})$");

    @Override
    public Message<?> preSend(
            Message<?> message,
            MessageChannel channel
    ) {

        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(
                        message,
                        StompHeaderAccessor.class
                );

        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }

        StompCommand command = accessor.getCommand();

        // Authenticate the WebSocket connection.
        if (command == StompCommand.CONNECT) {

            String authHeader =
                    accessor.getFirstNativeHeader("Authorization");

            if (authHeader == null || !authHeader.startsWith("Bearer ")) {
                throw new AccessDeniedException(
                        "Missing or invalid WebSocket authorization header"
                );
            }

            try {
                String jwt = authHeader.substring(7);
                String username = jwtUtil.extractUsername(jwt);

                if (username == null || username.isBlank()) {
                    throw new AccessDeniedException(
                            "Invalid authentication token"
                    );
                }

                UserDetails userDetails =
                        userService.loadUserByUsername(username);

                if (!jwtUtil.isTokenValid(jwt, userDetails)) {
                    throw new AccessDeniedException(
                            "Invalid or expired authentication token"
                    );
                }

                List<SimpleGrantedAuthority> authorities =
                        jwtUtil.extractRoles(jwt)
                                .stream()
                                .map(SimpleGrantedAuthority::new)
                                .toList();

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                userDetails,
                                null,
                                authorities
                        );

                accessor.setUser(authentication);

                log.debug(
                        "WebSocket authenticated for user: {}",
                        username
                );

            } catch (AccessDeniedException exception) {
                throw exception;
            } catch (Exception exception) {
                log.warn(
                        "WebSocket authentication failed: {}",
                        exception.getMessage()
                );

                throw new AccessDeniedException(
                        "WebSocket authentication failed"
                );
            }
        }

        // Authorize subscriptions to individual incidents.
        if (command == StompCommand.SUBSCRIBE) {

            String destination = accessor.getDestination();

            if (destination == null) {
                throw new AccessDeniedException(
                        "Subscription destination is missing"
                );
            }

            Matcher matcher =
                    INCIDENT_TOPIC_PATTERN.matcher(destination);

            if (!matcher.matches()) {
                throw new AccessDeniedException(
                        "Subscription to this destination is not allowed"
                );
            }

            String incidentId = matcher.group(1);

            if (!(accessor.getUser() instanceof Authentication authentication)
                    || !authentication.isAuthenticated()) {

                throw new AccessDeniedException(
                        "Authentication is required to subscribe"
                );
            }

            boolean permitted = permissionEvaluator.hasPermission(
                    authentication,
                    incidentId,
                    "incident",
                    "read"
            );

            if (!permitted) {
                throw new AccessDeniedException(
                        "You do not have permission to access this incident"
                );
            }
        }

        // Restrict client messages to application destinations.
        if (command == StompCommand.SEND) {

            String destination = accessor.getDestination();

            if (destination == null
                    || !destination.startsWith("/app/")) {

                throw new AccessDeniedException(
                        "Sending messages to this destination is not allowed"
                );
            }
        }

        return message;
    }
}
