/** Thrown by dev-only scripts (demo seed, demo tooling) when run in production. */
export class ProductionRefusedError extends Error {
  constructor(scriptName: string) {
    super(
      `${scriptName} is development tooling and refuses to run with NODE_ENV=production.`,
    );
    this.name = "ProductionRefusedError";
  }
}

/** Call first thing in a dev-only script, before any connection is opened. */
export function refuseInProduction(scriptName: string): void {
  if (process.env.NODE_ENV === "production") {
    throw new ProductionRefusedError(scriptName);
  }
}
