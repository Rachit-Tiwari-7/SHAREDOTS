export class SharedotsProtocolError extends Error {
    code;
    details;
    constructor(code, message, details) {
        super(message);
        this.name = "SharedotsProtocolError";
        this.code = code;
        this.details = details;
    }
}
export class NotImplementedError extends SharedotsProtocolError {
    constructor(feature, details) {
        super("NOT_IMPLEMENTED", `${feature} is not implemented yet`, details);
        this.name = "NotImplementedError";
    }
}
//# sourceMappingURL=types.js.map