
import { Client } from "@stomp/stompjs";
import { API_BASE_URL } from "../api/client";

export const subscribeToIncidentUpdates = (
    token,
    incidentIds,
    onUpdate
) => {
    // Validate JWT token
    if (!token) {
        console.error(
            "Cannot connect to incident updates: JWT token is missing."
        );
        return undefined;
    }

    // Validate incident IDs
    if (!Array.isArray(incidentIds) || incidentIds.length === 0) {
        console.warn(
            "No incident IDs provided for collaboration subscriptions."
        );
        return undefined;
    }

    // Validate callback
    if (typeof onUpdate !== "function") {
        console.error("onUpdate must be a function.");
        return undefined;
    }

    // Remove API path from the backend URL.
    // Example: http://localhost:8080/api/v1 -> http://localhost:8080
    const baseUrl = new URL(API_BASE_URL).origin;

    // Convert HTTP URL to WebSocket URL.
    // Expected URL: ws://localhost:8080/ws-soc
    const brokerURL = `${baseUrl.replace(/^http/, "ws")}/ws-soc`;

    // Remove invalid IDs and duplicate IDs.
    const uniqueIncidentIds = [
        ...new Set(
            incidentIds
                .filter((id) => id !== null && id !== undefined)
                .map((id) => String(id).trim())
                .filter((id) => /^[A-Za-z0-9-]{1,64}$/.test(id))
        ),
    ];

    if (uniqueIncidentIds.length === 0) {
        console.warn(
            "No valid incident IDs available for collaboration subscriptions."
        );
        return undefined;
    }

    const client = new Client({
        brokerURL,

        connectHeaders: {
            Authorization: `Bearer ${token}`,
        },

        reconnectDelay: 5000,

        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        onConnect: () => {
            console.log(
                "Connected to incident collaboration WebSocket:",
                brokerURL
            );

            uniqueIncidentIds.forEach((incidentId) => {
                client.subscribe(
                    `/topic/incidents/${incidentId}`,
                    (message) => {
                        try {
                            const event = JSON.parse(message.body);

                            console.log(
                                "Received incident collaboration event:",
                                event
                            );

                            onUpdate(event);
                        } catch (error) {
                            console.error(
                                "Failed to parse incident collaboration event:",
                                error
                            );
                        }
                    }
                );
            });
        },

        onStompError: (frame) => {
            console.error(
                "Incident collaboration STOMP error:",
                frame.headers?.message || frame.body
            );
        },

        onWebSocketError: (error) => {
            console.error(
                "Incident collaboration WebSocket error:",
                error
            );
        },

        onWebSocketClose: (event) => {
            console.warn(
                "Incident collaboration WebSocket closed:",
                event.code,
                event.reason
            );
        },

        onDisconnect: () => {
            console.log(
                "Disconnected from incident collaboration WebSocket."
            );
        },
    });

    client.activate();

    // Return cleanup function for React useEffect.
    return () => {
        if (client.active) {
            client.deactivate();
        }
    };
};
