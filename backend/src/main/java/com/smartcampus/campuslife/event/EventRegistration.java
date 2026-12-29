package com.smartcampus.campuslife.event;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Inscription d'un utilisateur à un événement (clé composite event_id + user_id). */
@Entity
@Table(name = "event_registration")
@Getter
@Setter
@NoArgsConstructor
public class EventRegistration {

    @EmbeddedId
    private EventRegistrationId id;

    @Column(name = "registered_at", nullable = false)
    private Instant registeredAt = Instant.now();

    public EventRegistration(EventRegistrationId id) {
        this.id = id;
    }
}
