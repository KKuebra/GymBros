import { Injectable } from "@nestjs/common";
import type { Prisma } from "./generated/prisma/client";
import { PrismaService } from "./prisma.service";

/**
 * Handle of a running transaction. Opaque for services: they only pass it on to
 * exported services or their own repository (ADR 2027-01-01-cross-module-transactions).
 */
export type Transaction = Prisma.TransactionClient;

/** Runs writes of several modules atomically; an error in `work` rolls all of them back. */
@Injectable()
export class TransactionRunner {
  constructor(private readonly prisma: PrismaService) {}

  run<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work);
  }
}
