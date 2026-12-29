package com.smartcampus.user;

import com.smartcampus.security.Roles;
import com.smartcampus.user.dto.MeResponse;
import com.smartcampus.user.dto.UpdateProfileRequest;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Mon compte")
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
@PreAuthorize(Roles.AUTHENTICATED)
public class MeController {

    private final UserService userService;

    @GetMapping
    public MeResponse me() {
        return userService.me();
    }

    @PutMapping
    public MeResponse update(@Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateMe(request);
    }
}
