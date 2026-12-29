package com.smartcampus.common;

import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Traduit des noms de tri « publics » (ex. lastName) vers les chemins JPA réels (ex. user.lastName). */
public final class Sorts {

    private Sorts() {
    }

    public static Pageable remap(Pageable pageable, Map<String, String> aliases) {
        if (pageable.getSort().isUnsorted()) {
            return pageable;
        }
        Sort sort = Sort.by(pageable.getSort().stream()
                .map(o -> o.withProperty(aliases.getOrDefault(o.getProperty(), o.getProperty())))
                .toList());
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }
}
