package com.smartcampus.academic.room;

import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoomService {

    private final RoomRepository roomRepository;

    public List<RoomResponse> list() {
        return roomRepository.findAllByOrderByCodeAsc().stream().map(RoomResponse::from).toList();
    }

    public RoomResponse get(Long id) {
        return RoomResponse.from(require(id));
    }

    public Room require(Long id) {
        return roomRepository.findById(id).orElseThrow(() -> NotFoundException.of("Salle", id));
    }

    @Transactional
    public RoomResponse create(RoomRequest request) {
        if (roomRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("La salle « " + request.code() + " » existe déjà");
        }
        Room r = new Room();
        apply(r, request);
        return RoomResponse.from(roomRepository.save(r));
    }

    @Transactional
    public RoomResponse update(Long id, RoomRequest request) {
        Room r = require(id);
        if (roomRepository.existsByCodeIgnoreCaseAndIdNot(request.code(), id)) {
            throw new ConflictException("La salle « " + request.code() + " » existe déjà");
        }
        apply(r, request);
        return RoomResponse.from(r);
    }

    @Transactional
    public void delete(Long id) {
        roomRepository.delete(require(id));
        roomRepository.flush();
    }

    private void apply(Room r, RoomRequest req) {
        r.setCode(req.code().trim().toUpperCase());
        r.setName(req.name().trim());
        r.setBuilding(req.building());
        r.setCapacity(req.capacity());
        r.setType(req.type() != null ? req.type() : RoomType.SALLE);
    }
}
