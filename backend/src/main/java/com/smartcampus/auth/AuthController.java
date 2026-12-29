package com.smartcampus.auth;

import com.smartcampus.security.CurrentUserService;
import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Authentification")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final CurrentUserService currentUserService;
    private final LoginEventService loginEventService;

    @Operation(summary = "Signale une connexion (appelé par le frontend après le login Keycloak)",
            description = "Journalise la session (claim sid) une seule fois et envoie l'e-mail « nouvelle connexion ».")
    @PostMapping("/login-event")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.AUTHENTICATED)
    public void loginEvent(HttpServletRequest request) {
        loginEventService.record(currentUserService.currentUser(), currentUserService.jwt(),
                ClientInfo.ip(request), ClientInfo.userAgent(request));
    }
}
