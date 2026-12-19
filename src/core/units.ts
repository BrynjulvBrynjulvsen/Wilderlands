import type { InscriptionCopy } from "./knowledgeReturn";
import { valid } from "./grid";

export const movementBudget = 40;
export const stackLimit = 9;

export const capabilityScope = {
  Swimming: "individual",
  Scouting: "shared",
  Engineer: "enabling",
} as const;

export type Capability = keyof typeof capabilityScope;
export const specializations = ["Trailblazer", "Lookout"] as const;
export type Specialization = (typeof specializations)[number];
export type Specialize = {
  type: "specialize";
  unitId: string;
  specialization: Specialization;
};

export interface Unit {
  readonly id: string;
  readonly name: string;
  readonly kind: "hero" | "troops";
  readonly figures: number;
  readonly hpPerFigure: number;
  readonly attackPerFigure: number;
  readonly hp: number;
  readonly capabilities: readonly Capability[];
  readonly inventory?: readonly InscriptionCopy[];
  readonly specialization?: "pending" | Specialization;
}

export interface Stack {
  readonly id: string;
  readonly units: readonly Unit[];
  readonly at: number;
  readonly points: number;
  readonly destination: number | null;
  readonly woundedTurn?: number;
}

export function hasSpecialist(stack: Stack, specialization: Specialization) {
  return stack.units.some(
    (unit) =>
      unit.kind === "hero" &&
      unit.hp > 0 &&
      unit.specialization === specialization,
  );
}

export function learnSpecialization(
  stack: Stack,
  command: Specialize,
): Stack | null {
  const hero = stack.units.find((unit) => unit.id === command.unitId);
  if (
    hero?.kind !== "hero" ||
    hero.specialization !== "pending" ||
    !specializations.includes(command.specialization)
  )
    return null;
  const trained = { ...hero, specialization: command.specialization };
  return {
    ...stack,
    units: stack.units.map((unit) => (unit === hero ? trained : unit)),
  };
}

export function maximumHealth(unit: Unit) {
  return unit.figures * unit.hpPerFigure;
}

export function livingFigures(unit: Unit) {
  return Math.ceil(unit.hp / unit.hpPerFigure);
}

export function attackPower(unit: Unit) {
  return livingFigures(unit) * unit.attackPerFigure;
}

function requireAmount(amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0)
    throw new RangeError("Expected a nonnegative whole number");
}

export function damage(unit: Unit, amount: number): Unit {
  requireAmount(amount);
  return { ...unit, hp: Math.max(0, unit.hp - amount) };
}

export function heal(unit: Unit, amount: number): Unit {
  requireAmount(amount);
  if (unit.hp === 0) return unit;
  return { ...unit, hp: Math.min(maximumHealth(unit), unit.hp + amount) };
}

function validateMember(unit: Unit) {
  if (
    unit.specialization !== undefined &&
    unit.specialization !== "pending" &&
    !specializations.includes(unit.specialization)
  )
    throw new Error("Unknown specialization");
  if (unit.specialization !== undefined && unit.kind !== "hero")
    throw new Error("Only heroes can specialize");
  if (unit.inventory?.length && unit.kind !== "hero")
    throw new Error("Only heroes can carry inscriptions");
  if (!unit.id.trim()) throw new Error("Missing unit ID");
  if (new Set(unit.capabilities).size !== unit.capabilities.length)
    throw new Error("Duplicate unit capability");
  requireAmount(unit.figures);
  requireAmount(unit.hpPerFigure);
  requireAmount(unit.attackPerFigure);
  requireAmount(maximumHealth(unit));
  requireAmount(unit.figures * unit.attackPerFigure);
  requireAmount(unit.hp);
  if (unit.kind === "hero" && unit.figures !== 1)
    throw new Error("A hero has one figure");
  if (unit.hp === 0 || unit.hp > maximumHealth(unit))
    throw new Error(
      "Stack members must be alive and within their health limit",
    );
}

function validateJourney({ at, destination, points, woundedTurn }: Stack) {
  if (
    woundedTurn !== undefined &&
    (!Number.isSafeInteger(woundedTurn) || woundedTurn < 1)
  )
    throw new RangeError("Invalid wound turn");
  if (!valid(at)) throw new RangeError("Invalid stack position");
  if (destination !== null && (!valid(destination) || destination === at))
    throw new RangeError("Invalid stack destination");
  if (!Number.isSafeInteger(points) || points < 0 || points > movementBudget)
    throw new RangeError("Invalid remaining movement points");
}

export function createStack(stack: Stack): Stack {
  validateJourney(stack);
  if (!stack.id.trim()) throw new Error("Missing stack ID");
  if (stack.units.length < 1 || stack.units.length > stackLimit)
    throw new Error(`A stack needs 1 to ${stackLimit} units`);
  const ids = new Set<string>();
  for (const unit of stack.units) {
    validateMember(unit);
    if (unit.id === stack.id) throw new Error("A stack needs its own ID");
    if (ids.has(unit.id)) throw new Error("Duplicate unit ID");
    ids.add(unit.id);
  }
  return { ...stack, units: [...stack.units] };
}

export function capabilityProviders(stack: Stack, capability: Capability) {
  return stack.units.filter(
    (unit) => unit.hp > 0 && unit.capabilities.includes(capability),
  );
}

export function stackMeetsRequirement(stack: Stack, capability: Capability) {
  const providers = capabilityProviders(stack, capability);
  if (capabilityScope[capability] === "individual")
    return providers.length === stack.units.length;
  return providers.length > 0;
}
