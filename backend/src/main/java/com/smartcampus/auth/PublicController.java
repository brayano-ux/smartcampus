package com.smartcampus.auth;

import com.smartcampus.academic.program.ProgramService;
import com.smartcampus.academic.program.PublicProgramResponse;
import com.smartcampus.auth.dto.RegisterRequest;
import com.smartcampus.auth.dto.RegisterResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Public")
@SecurityRequirements
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicController {

    private final ProgramService programService;
    private final RegistrationService registrationService;

    @GetMapping("/programs")
    public List<PublicProgramResponse> programs() {
        return programService.publicCatalog();
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisterResponse register(@Valid @RequestBody RegisterRequest request) {
        return registrationService.register(request);
    }
}
