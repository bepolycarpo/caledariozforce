import { useState } from "react";
import { Swords, Dice6, Users, Sparkles } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CharacterSheetList } from "./CharacterSheetList";
import { DiceRoller } from "./DiceRoller";

/**
 * RPG ZFORCE — módulo dentro da view Dia a Dia.
 * Subabas: Fichas, Dados. (Missões da guilda migraram para a Central de Operações.)
 */
export function RpgSection() {
  const [tab, setTab] = useState("fichas");

  return (
    <section className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-background to-primary/[0.03] p-5 sm:p-6 shadow-premium">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-fuchsia-500/10 blur-3xl"
      />

      <header className="relative flex flex-wrap items-start justify-between gap-3 mb-5">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
            <Swords className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
              RPG ZFORCE
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-primary">
                <Sparkles className="h-3 w-3" /> beta
              </span>
            </h2>
            <p className="text-sm text-muted-foreground">
              Fichas de personagem e rolagens da guilda editorial ZFORCE. Missões vivem agora na Central de Operações.
            </p>
          </div>
        </div>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="relative">
        <TabsList className="w-full sm:w-auto flex flex-wrap gap-1 bg-card/80 backdrop-blur border border-border/70 p-1 rounded-xl">
          <TabsTrigger value="fichas" className="gap-1.5">
            <Users className="h-3.5 w-3.5" /> Fichas de Personagem
          </TabsTrigger>
          <TabsTrigger value="dados" className="gap-1.5">
            <Dice6 className="h-3.5 w-3.5" /> Dados de RPG
          </TabsTrigger>
        </TabsList>

        <TabsContent value="fichas" className="mt-5">
          <CharacterSheetList />
        </TabsContent>

        <TabsContent value="dados" className="mt-5">
          <DiceRoller />
        </TabsContent>
      </Tabs>
    </section>
  );
}

