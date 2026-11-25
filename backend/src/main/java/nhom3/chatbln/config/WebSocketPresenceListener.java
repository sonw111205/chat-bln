package nhom3.chatbln.config;

import nhom3.chatbln.dto.PresenceEvent;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.UserRepository;
import nhom3.chatbln.security.JwtService;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class WebSocketPresenceListener {

    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    private final Map<String, String> sessionToUsername = new ConcurrentHashMap<>();
    private final Map<String, Set<String>> usernameToSessions = new ConcurrentHashMap<>();

    public WebSocketPresenceListener(
            JwtService jwtService,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @EventListener
    public void handleSessionConnect(SessionConnectEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        String sessionId = accessor.getSessionId();
        String authHeader = accessor.getFirstNativeHeader("Authorization");

        if (sessionId == null || authHeader == null || !authHeader.startsWith("Bearer ")) {
            return;
        }

        try {
            String token = authHeader.substring(7);
            String username = jwtService.extractUsername(token);
            if (username == null || !jwtService.isTokenValid(token, username)) {
                return;
            }

            sessionToUsername.put(sessionId, username);
            usernameToSessions.computeIfAbsent(username, k -> ConcurrentHashMap.newKeySet()).add(sessionId);
            updatePresence(username, true);
        } catch (Exception ignored) {
        }
    }

    @EventListener
    public void handleSessionDisconnect(SessionDisconnectEvent event) {
        String sessionId = event.getSessionId();
        if (sessionId == null) {
            return;
        }

        String username = sessionToUsername.remove(sessionId);
        if (username == null) {
            return;
        }

        Set<String> sessions = usernameToSessions.get(username);
        if (sessions != null) {
            sessions.remove(sessionId);
            if (sessions.isEmpty()) {
                usernameToSessions.remove(username);
                updatePresence(username, false);
            }
        }
    }

    public void updatePresence(String username, boolean online) {
        userRepository.findByUsername(username).ifPresent(user -> {
            LocalDateTime now = LocalDateTime.now();
            user.setIsOnline(online);
            user.setLastSeen(now);
            User saved = userRepository.save(user);
            messagingTemplate.convertAndSend(
                    "/topic/presence",
                    new PresenceEvent(
                            saved.getId(),
                            saved.getUsername(),
                            saved.getEffectiveIsOnline(),
                            saved.getEffectivePresenceStatus(),
                            saved.getLastSeen()
                    )
            );
        });
    }
}
