import { describe, expect, it } from "vitest";
import { canonicalOwners, hasOwner, splitOwners, teamOwnerNames, toggleOwner } from "./owners";

const team = ["Aly", "Markim", "Zazá", "Bê Polycarpo"];

describe("owners", () => {
  it("separa por vírgula e por ' e '", () => {
    expect(splitOwners("Aly e Markim")).toEqual(["Aly", "Markim"]);
    expect(splitOwners(" Aly ,  Zoel ")).toEqual(["Aly", "Zoel"]);
    expect(splitOwners("")).toEqual([]);
  });

  it("acerta maiúsculas, acentos e espaços para o nome da equipe", () => {
    expect(canonicalOwners("markim ", team)).toBe("Markim");
    expect(canonicalOwners("ZAZA e aly", team)).toBe("Zazá, Aly");
    expect(canonicalOwners("Edição", team)).toBe("Edição");
  });

  it("não repete o mesmo nome", () => {
    expect(canonicalOwners("Markim, markim", team)).toBe("Markim");
  });

  it("liga e desliga um nome", () => {
    expect(toggleOwner("", "Aly")).toBe("Aly");
    expect(toggleOwner("Aly", "Markim")).toBe("Aly, Markim");
    expect(toggleOwner("Aly, Markim", "aly")).toBe("Markim");
    expect(hasOwner("Aly, Markim", "markim")).toBe(true);
  });
});

describe("teamOwnerNames", () => {
  it("usa o primeiro nome, a grafia da equipe e tira o Admin", () => {
    expect(
      teamOwnerNames(["Admin", "Aly Comunicação", "Bê Polycarpo", "LEONARDO", "Luiz-mc lovin", "Zaza", "Markim", "Wilian Lopes", null]),
    ).toEqual(["Aly", "Bê Polycarpo", "Leonardo", "Luiz", "Markim", "Z", "Zazá"]);
  });
});
