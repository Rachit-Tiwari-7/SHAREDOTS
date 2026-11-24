export interface DecodedInvite {
    coordinatorUrl: string;
    roomId: string;
    token: string;
}
export declare function encodeInviteCode(coordinatorUrl: string, roomId: string, token: string): string;
export declare function decodeInviteCode(rawInput: string): DecodedInvite | null;
//# sourceMappingURL=invite.d.ts.map