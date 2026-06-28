import { supabase } from './supabase';

/* ── Années scolaires ── */
export async function fetchAnnees() {
  const { data, error } = await supabase
    .from('annees_scolaires')
    .select('*')
    .order('label', { ascending: false });
  if (error) throw error;
  return data;
}

export async function createAnnee(label) {
  const { data, error } = await supabase
    .from('annees_scolaires')
    .insert({ label })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAnnee(id) {
  const { error } = await supabase.from('annees_scolaires').delete().eq('id', id);
  if (error) throw error;
}

/* ── Élèves + notes ── */
export async function fetchEleves(anneeId, niveau) {
  const { data, error } = await supabase
    .from('eleves')
    .select('*, notes(*)')
    .eq('annee_scolaire_id', anneeId)
    .eq('niveau', niveau)
    .order('nom');
  if (error) throw error;
  // Convertir notes array → objet { matiere: valeur }
  return data.map((e) => ({
    ...e,
    notes: Object.fromEntries(e.notes.map((n) => [n.matiere, n.valeur])),
  }));
}

export async function createEleve({ nom, niveau, anneeId, notes }) {
  // 1. Créer l'élève
  const { data: eleve, error: e1 } = await supabase
    .from('eleves')
    .insert({ nom, niveau, annee_scolaire_id: anneeId })
    .select()
    .single();
  if (e1) throw e1;

  // 2. Insérer toutes les notes
  const notesRows = Object.entries(notes).map(([matiere, valeur]) => ({
    eleve_id: eleve.id,
    matiere,
    valeur,
  }));
  const { error: e2 } = await supabase.from('notes').insert(notesRows);
  if (e2) throw e2;

  return { ...eleve, notes };
}

export async function updateEleveNotes({ eleveId, notes }) {
  // Upsert toutes les notes (insert ou update si déjà existant)
  const notesRows = Object.entries(notes).map(([matiere, valeur]) => ({
    eleve_id: eleveId,
    matiere,
    valeur,
  }));
  const { error } = await supabase
    .from('notes')
    .upsert(notesRows, { onConflict: 'eleve_id,matiere' });
  if (error) throw error;
}

export async function deleteEleve(id) {
  const { error } = await supabase.from('eleves').delete().eq('id', id);
  if (error) throw error;
}
