export class ErrorValidacion extends Error {
  readonly campos: Record<string, string>;

  constructor(message: string, campos: Record<string, string> = {}) {
    super(message);
    this.name = "ErrorValidacion";
    this.campos = campos;
  }
}

export class ErrorNoEncontrado extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErrorNoEncontrado";
  }
}

export class ErrorConflicto extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ErrorConflicto";
  }
}
