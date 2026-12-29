package com.smartcampus.academic.room;

public record RoomResponse(Long id, String code, String name, String building, Integer capacity, RoomType type) {

    public static RoomResponse from(Room r) {
        return new RoomResponse(r.getId(), r.getCode(), r.getName(), r.getBuilding(), r.getCapacity(), r.getType());
    }
}
