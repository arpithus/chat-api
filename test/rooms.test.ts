import { describe, expect, it } from "vitest";
import { RoomRegistry, isValidRoomName } from "../src/rooms.js";

describe("RoomRegistry", () => {
  it("joins, counts and lists members", () => {
    const rooms = new RoomRegistry<string>();
    expect(rooms.join("general", "a")).toBe(1);
    expect(rooms.join("general", "b")).toBe(2);
    expect(rooms.join("general", "a")).toBe(2); // idempotent
    expect(rooms.members("general")).toEqual(["a", "b"]);
    expect(rooms.has("general", "a")).toBe(true);
  });

  it("leave removes the member and deletes empty rooms", () => {
    const rooms = new RoomRegistry<string>();
    rooms.join("general", "a");
    expect(rooms.leave("general", "a")).toBe(0);
    expect(rooms.members("general")).toEqual([]);
    expect(rooms.leave("general", "a")).toBe(0);
  });

  it("leaveAll removes a member from every room", () => {
    const rooms = new RoomRegistry<string>();
    rooms.join("general", "a");
    rooms.join("random", "a");
    rooms.join("random", "b");
    expect(rooms.leaveAll("a").sort()).toEqual(["general", "random"]);
    expect(rooms.members("random")).toEqual(["b"]);
  });
});

describe("isValidRoomName", () => {
  it("accepts simple names and rejects the rest", () => {
    expect(isValidRoomName("general")).toBe(true);
    expect(isValidRoomName("room-1_2")).toBe(true);
    expect(isValidRoomName("")).toBe(false);
    expect(isValidRoomName("has space")).toBe(false);
    expect(isValidRoomName("a".repeat(65))).toBe(false);
    expect(isValidRoomName(42)).toBe(false);
  });
});
