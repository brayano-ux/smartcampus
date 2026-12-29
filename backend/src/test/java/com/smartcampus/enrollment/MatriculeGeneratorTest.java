package com.smartcampus.enrollment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.smartcampus.common.exception.ConflictException;
import org.junit.jupiter.api.Test;

class MatriculeGeneratorTest {

    @Test
    void firstMatriculeOfTheYear() {
        assertThat(MatriculeGenerator.next(2026, null)).isEqualTo("SC20260001");
    }

    @Test
    void incrementsTheHighestExisting() {
        assertThat(MatriculeGenerator.next(2026, "SC20260041")).isEqualTo("SC20260042");
        assertThat(MatriculeGenerator.next(2027, "SC20270999")).isEqualTo("SC20271000");
    }

    @Test
    void ignoresMalformedOrOtherYearValues() {
        assertThat(MatriculeGenerator.next(2026, "SC20250077")).isEqualTo("SC20260001");
        assertThat(MatriculeGenerator.next(2026, "SC2026ABCD")).isEqualTo("SC20260001");
    }

    @Test
    void likePatternMatchesExactlyFourDigits() {
        assertThat(MatriculeGenerator.likePattern(2026)).isEqualTo("SC2026____");
    }

    @Test
    void failsWhenExhausted() {
        assertThatThrownBy(() -> MatriculeGenerator.next(2026, "SC20269999")).isInstanceOf(ConflictException.class);
    }
}
