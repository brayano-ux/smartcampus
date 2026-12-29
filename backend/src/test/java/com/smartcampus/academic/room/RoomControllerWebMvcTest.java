package com.smartcampus.academic.room;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.smartcampus.security.CurrentUserService;
import com.smartcampus.security.SecurityConfig;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(RoomController.class)
@Import(SecurityConfig.class)
class RoomControllerWebMvcTest {

    private static final String BODY = """
            {"code":"S201","name":"Salle 201","building":"Bâtiment B","capacity":50,"type":"SALLE"}
            """;

    @Autowired
    private MockMvc mvc;

    @MockitoBean
    private RoomService roomService;
    @MockitoBean
    private CurrentUserService currentUserService;
    @MockitoBean
    private JwtDecoder jwtDecoder;

    @Test
    void anonymousIsRejectedWith401ProblemDetail() throws Exception {
        mvc.perform(get("/api/rooms"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void anyAuthenticatedUserCanRead() throws Exception {
        when(roomService.list()).thenReturn(List.of(
                new RoomResponse(1L, "AMPHI-A", "Amphithéâtre A", "Bâtiment A", 400, RoomType.AMPHI)));

        mvc.perform(get("/api/rooms").with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ETUDIANT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("AMPHI-A"));
    }

    @Test
    void studentCannotCreateRoom() throws Exception {
        mvc.perform(post("/api/rooms").contentType(MediaType.APPLICATION_JSON).content(BODY)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ETUDIANT"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void scolariteCanCreateRoom() throws Exception {
        when(roomService.create(any())).thenReturn(
                new RoomResponse(7L, "S201", "Salle 201", "Bâtiment B", 50, RoomType.SALLE));

        mvc.perform(post("/api/rooms").contentType(MediaType.APPLICATION_JSON).content(BODY)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_SCOLARITE"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(7));
    }

    @Test
    void invalidBodyReturns400WithFieldErrors() throws Exception {
        mvc.perform(post("/api/rooms").contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"\",\"capacity\":0}")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.code").exists())
                .andExpect(jsonPath("$.errors.name").exists())
                .andExpect(jsonPath("$.errors.capacity").exists());
    }
}
