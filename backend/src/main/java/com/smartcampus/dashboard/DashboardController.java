package com.smartcampus.dashboard;

import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Mon compte")
@RestController
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/api/me/dashboard")
    @PreAuthorize(Roles.AUTHENTICATED)
    public DashboardResponse dashboard() {
        return dashboardService.forCurrentUser();
    }
}
