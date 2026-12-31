import type { SupabaseClient } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "./button";
import { ExpandingSearch } from "./expanding-search";
import { FoldAway } from "./lists";
import { RemovableRows } from "./removable-rows";
import { supabase } from "./supabase";
import { useWords } from "./texts";
import { EmptyState, Panel, Pill } from "./ui";

const WORDS = {
  sv: {
    mine: "Mina företag",
    find: "Sök företag",
    hint: "Företagets namn",
    none: "Inget företag heter så.",
    ask: "Be om anslutning",
    asked: "Förfrågan är skickad. Företaget måste godkänna den.",
    waiting: "Väntar på svar",
    connected: "Ansluten",
    empty: "Inga företag än",
    emptyText: "Sök upp ett företag och be om att bli ansluten. Du kan avsluta när du vill.",
    leave: "Avsluta",
    holdLeave: "Håll för att avsluta",
    requests: "Vill bli anslutna",
    people: "Anslutna",
    approve: "Godkänn",
    approved: "Ansluten.",
    refuse: "Avvisa",
    holdRefuse: "Håll för att avvisa",
    nobody: "Ingen är ansluten än",
    nobodyText: "Den som vill bli ansluten söker upp ert företag i sin egen app.",
    failed: "Det gick inte. Försök igen.",
  },
  en: {
    mine: "My companies",
    find: "Search companies",
    hint: "Name of the company",
    none: "No company has that name.",
    ask: "Ask to be connected",
    asked: "The request is sent. The company has to approve it.",
    waiting: "Waiting for an answer",
    connected: "Connected",
    empty: "No companies yet",
    emptyText: "Search for a company and ask to be connected. You can end it at any time.",
    leave: "Leave",
    holdLeave: "Hold to leave",
    requests: "Want to be connected",
    people: "Connected",
    approve: "Approve",
    approved: "Connected.",
    refuse: "Refuse",
    holdRefuse: "Hold to refuse",
    nobody: "Nobody is connected yet",
    nobodyText: "Whoever wants to be connected searches for your company in their own app.",
    failed: "That did not work. Try again.",
  },
};

/** The table and functions of connections.sql are not in the app's generated types until they are generated again. */
const db = () => supabase as unknown as SupabaseClient;
async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}
async function end(id: string) {
  const { error } = await db().from("company_connections").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

type Mine = { id: string; company_id: string; company_name: string; approved_at: string | null };

/** For the person: find a company, ask to be connected, and leave. Needs connections.sql. */
export function MyConnections({ name }: { name: string }) {
  const w = useWords(WORDS);
  const client = useQueryClient();
  const queryKey = ["my-connections"];
  const mine = useQuery({ queryKey, queryFn: () => call<Mine[]>("my_connections") });
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const found = useQuery({
    queryKey: ["company-search", query],
    enabled: query !== "",
    queryFn: () => call<{ id: string; name: string }[]>("search_companies", { _query: query }),
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  const ask = useMutation({
    mutationFn: (company: string) =>
      call<string>("request_connection", { _company_id: company, _name: name }),
    onSuccess: async () => {
      setText("");
      setQuery("");
      toast.success(w.asked);
      await refresh();
    },
    onError: () => toast.error(w.failed),
  });
  const list = mine.data ?? [];
  const free = (found.data ?? []).filter((c) => !list.some((m) => m.company_id === c.id));
  return (
    <Panel title={w.mine}>
      <div className="fd-stack">
        <ExpandingSearch
          label={w.find}
          placeholder={w.hint}
          value={text}
          onChange={(v) => {
            setText(v);
            if (!v.trim()) setQuery("");
          }}
          onSearch={setQuery}
          busy={found.isFetching}
        />
        <div role="status">
          {found.isSuccess && free.length === 0 && <p className="fd-muted">{w.none}</p>}
          {found.isError && <p className="fd-error">{w.failed}</p>}
        </div>
      </div>
      {free.length > 0 && (
        <ul className="fd-rows">
          {free.map((c) => (
            <li key={c.id} className="fd-row">
              <div>{c.name}</div>
              <Button disabled={ask.isPending} onClick={() => ask.mutate(c.id)}>
                {w.ask}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <FoldAway show={list.length > 0}>
        <RemovableRows
          items={list}
          keyOf={(m) => m.id}
          nameOf={(m) => m.company_name}
          removeLabel={w.leave}
          holdLabel={w.holdLeave}
          onRemove={async (m) => {
            await end(m.id);
            await refresh();
          }}
        >
          {(m) => (
            <>
              {m.company_name}{" "}
              <Pill tone={m.approved_at ? "success" : "warning"}>
                {m.approved_at ? w.connected : w.waiting}
              </Pill>
            </>
          )}
        </RemovableRows>
      </FoldAway>
      {mine.isError && <p className="fd-error fd-stack">{w.failed}</p>}
      {mine.isSuccess && list.length === 0 && (
        <EmptyState icon={Building2} title={w.empty}>
          {w.emptyText}
        </EmptyState>
      )}
    </Panel>
  );
}

type Person = { id: string; person_name: string; approved_at: string | null };

/** For the company: those who ask, and those who are connected. Needs connections.sql and an admin of the company. */
export function CompanyConnections({ companyId }: { companyId: string }) {
  const w = useWords(WORDS);
  const client = useQueryClient();
  const queryKey = ["company-connections", companyId];
  const all = useQuery({
    queryKey,
    queryFn: async (): Promise<Person[]> => {
      const { data, error } = await db()
        .from("company_connections")
        .select("id, person_name, approved_at")
        .eq("company_id", companyId)
        .order("person_name");
      if (error) throw new Error(error.message);
      return data as Person[];
    },
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  const approve = useMutation({
    mutationFn: (id: string) => call<null>("approve_connection", { _id: id }),
    onSuccess: async () => {
      toast.success(w.approved);
      await refresh();
    },
    onError: () => toast.error(w.failed),
  });
  const people = all.data ?? [];
  const waiting = people.filter((p) => !p.approved_at);
  const connected = people.filter((p) => p.approved_at);
  const remove = async (p: Person) => {
    await end(p.id);
    await refresh();
  };
  return (
    <div className="fd-import">
      <FoldAway show={waiting.length > 0}>
        <Panel title={w.requests}>
          <RemovableRows
            items={waiting}
            keyOf={(p) => p.id}
            nameOf={(p) => p.person_name}
            removeLabel={w.refuse}
            holdLabel={w.holdRefuse}
            onRemove={remove}
          >
            {(p) => (
              <div className="fd-actions">
                <span>{p.person_name}</span>
                <Button disabled={approve.isPending} onClick={() => approve.mutate(p.id)}>
                  {w.approve}
                </Button>
              </div>
            )}
          </RemovableRows>
        </Panel>
      </FoldAway>
      <Panel title={w.people}>
        {all.isError && <p className="fd-error fd-stack">{w.failed}</p>}
        <RemovableRows
          items={connected}
          keyOf={(p) => p.id}
          nameOf={(p) => p.person_name}
          onRemove={remove}
        >
          {(p) => p.person_name}
        </RemovableRows>
        {all.isSuccess && connected.length === 0 && (
          <EmptyState icon={Building2} title={w.nobody}>
            {w.nobodyText}
          </EmptyState>
        )}
      </Panel>
    </div>
  );
}
