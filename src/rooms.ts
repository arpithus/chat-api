/**
 * In-memory room registry: room name -> set of member sockets.
 * Generic over the socket type so the registry is testable without
 * real WebSocket connections. Redis pub/sub replaces this when the
 * API runs on more than one instance (roadmap).
 */
export class RoomRegistry<T> {
  private rooms = new Map<string, Set<T>>();

  /** Add a member; returns the room's member count after joining. */
  join(room: string, member: T): number {
    let members = this.rooms.get(room);
    if (!members) {
      members = new Set();
      this.rooms.set(room, members);
    }
    members.add(member);
    return members.size;
  }

  /** Remove a member; empty rooms are deleted. Returns remaining count. */
  leave(room: string, member: T): number {
    const members = this.rooms.get(room);
    if (!members) return 0;
    members.delete(member);
    if (members.size === 0) this.rooms.delete(room);
    return members.size;
  }

  /** Remove a member from every room (socket close). Returns rooms left. */
  leaveAll(member: T): string[] {
    const left: string[] = [];
    for (const [room, members] of this.rooms) {
      if (members.delete(member)) {
        left.push(room);
        if (members.size === 0) this.rooms.delete(room);
      }
    }
    return left;
  }

  members(room: string): T[] {
    return [...(this.rooms.get(room) ?? [])];
  }

  has(room: string, member: T): boolean {
    return this.rooms.get(room)?.has(member) ?? false;
  }
}

/** Room names: 1-64 chars of letters, digits, dash or underscore. */
export function isValidRoomName(room: unknown): room is string {
  return typeof room === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(room);
}
