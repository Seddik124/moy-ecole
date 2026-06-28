import { useState, useEffect, useCallback } from 'react';
import './App.css';
import { getModulesForYear, calcMoyenne, getTaqdeer, YEAR_LABELS } from './data';
import { fetchAnnees, createAnnee, deleteAnnee, fetchEleves, createEleve, updateEleveNotes, deleteEleve } from './api';

/* ══════════════════════════════
   StudentForm (ajout + édition)
══════════════════════════════ */
function StudentForm({ year, initialNotes = {}, onSave, onCancel, saving }) {
  const modules = getModulesForYear(year);
  const [notes, setNotes] = useState(() => {
    const init = {};
    modules.forEach(m => m.subjects.forEach(s => { init[s] = initialNotes[s] ?? ''; }));
    return init;
  });
  const [errors, setErrors] = useState({});

  const handleChange = (subject, value) => {
    setNotes(prev => ({ ...prev, [subject]: value }));
    if (errors[subject]) setErrors(prev => ({ ...prev, [subject]: false }));
  };

  const handleSave = () => {
    const allSubjects = modules.flatMap(m => m.subjects);
    const newErrors = {};
    let valid = true;
    allSubjects.forEach(s => {
      const v = parseFloat(notes[s]);
      if (notes[s] === '' || isNaN(v) || v < 0 || v > 20) { newErrors[s] = true; valid = false; }
    });
    if (!valid) { setErrors(newErrors); return; }
    const finalNotes = {};
    allSubjects.forEach(s => { finalNotes[s] = parseFloat(parseFloat(notes[s]).toFixed(2)); });
    onSave(finalNotes);
  };

  return (
    <>
      <div className="modules-grid">
        {modules.map(mod => (
          <div className="module-card" key={mod.key}>
            <div className="module-card-header" style={{ color: mod.color, background: mod.bgColor, borderBottom: `2px solid ${mod.color}` }}>
              ◆ {mod.label}
            </div>
            {mod.subjects.map(subject => (
              <div className="note-row" key={subject}>
                <label>{subject}</label>
                <input
                  className={`note-input${errors[subject] ? ' error' : ''}`}
                  type="number" min="0" max="20" step="0.25"
                  placeholder="—"
                  value={notes[subject]}
                  onChange={e => handleChange(subject, e.target.value)}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ display:'flex', justifyContent:'flex-end', gap:8, marginTop:8 }}>
        <button className="btn" onClick={onCancel} disabled={saving}>إلغاء ✕</button>
        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'جارٍ الحفظ...' : 'حفظ ✓'}
        </button>
      </div>
    </>
  );
}

/* ══════════════════════════
   Modal édition notes
══════════════════════════ */
function EditModal({ eleve, year, onSave, onClose, saving }) {
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>✏️ تعديل نقاط: {eleve.nom}</h3>
          <button className="btn btn-sm" onClick={onClose}>✕</button>
        </div>
        <StudentForm
          year={year}
          initialNotes={eleve.notes}
          onSave={onSave}
          onCancel={onClose}
          saving={saving}
        />
      </div>
    </div>
  );
}

/* ══════════════════════════
   RankingTab
══════════════════════════ */
function RankingTab({ eleves, year, onEdit, onDelete }) {
  if (!eleves.length) return (
    <div className="empty-state">
      <div className="icon">🎒</div>
      <p>لم يتم إضافة أي تلميذ بعد</p>
      <p style={{ fontSize:12, marginTop:4, color:'#9ca3af' }}>أضف تلاميذ باستخدام الزر أعلاه</p>
    </div>
  );

  const sorted = [...eleves].map(e => ({ ...e, moy: calcMoyenne(e.notes) })).sort((a,b) => b.moy - a.moy);
  const avg = sorted.reduce((a,b) => a+b.moy, 0) / sorted.length;

  return (
    <>
      <div className="stats-bar">
        <div className="stat-card"><div className="stat-val">{eleves.length}</div><div className="stat-lbl">عدد التلاميذ</div></div>
        <div className="stat-card"><div className="stat-val">{avg.toFixed(2)}</div><div className="stat-lbl">معدل الفصل</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'#1a7a4a'}}>{sorted[0].moy.toFixed(2)}</div><div className="stat-lbl">أعلى معدل</div></div>
        <div className="stat-card"><div className="stat-val" style={{color:'#c0392b'}}>{sorted[sorted.length-1].moy.toFixed(2)}</div><div className="stat-lbl">أدنى معدل</div></div>
      </div>
      <table className="ranking-table">
        <thead>
          <tr>
            <th style={{width:60}}>الرتبة</th>
            <th>اسم التلميذ</th>
            <th style={{width:120}}>المعدل / 20</th>
            <th style={{width:100}}>التقدير</th>
            <th style={{width:100}}>إجراءات</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e, rank) => {
            const taq = getTaqdeer(e.moy);
            const medals = ['🥇','🥈','🥉'];
            const rowClass = rank===0?'row-gold':rank===1?'row-silver':rank===2?'row-bronze':'';
            return (
              <tr key={e.id} className={rowClass}>
                <td style={{fontWeight:600}}>{medals[rank] || rank+1}</td>
                <td style={{textAlign:'right',paddingRight:16,fontWeight:500}}>{e.nom}</td>
                <td style={{fontWeight:600,color:e.moy>=10?'#1a5c2a':'#7b241c'}}>{e.moy.toFixed(2)}</td>
                <td><span className="badge" style={{background:taq.bg,color:taq.color}}>{taq.label}</span></td>
                <td>
                  <div className="action-btns">
                    <button className="btn-icon" title="تعديل" onClick={() => onEdit(e)}>✏️</button>
                    <button className="btn-icon" title="حذف" onClick={() => onDelete(e)} style={{color:'var(--red)'}}>🗑️</button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}

/* ══════════════════════════
   NotesTab
══════════════════════════ */
function NotesTab({ eleves, year, onEdit, onDelete }) {
  const modules = getModulesForYear(year);
  if (!eleves.length) return (
    <div className="empty-state"><div className="icon">📋</div><p>لم يتم إضافة أي تلميذ بعد</p></div>
  );
  const sorted = [...eleves].map(e => ({ ...e, moy: calcMoyenne(e.notes) })).sort((a,b) => b.moy - a.moy);
  return (
    <div className="notes-container">
      <table className="notes-table">
        <thead>
          <tr>
            <th className="th-name" rowSpan={2}>الاسم</th>
            {modules.map(mod => (
              <th key={mod.key} colSpan={mod.subjects.length + 1} style={{background:mod.bgColor,color:mod.color}}>{mod.label}</th>
            ))}
            <th className="th-moyenne" rowSpan={2}>المعدل العام</th>
            <th className="th-name" rowSpan={2}>إجراءات</th>
          </tr>
          <tr>
            {modules.map(mod => (
              <>
                {mod.subjects.map(sub => (
                  <th key={sub} style={{background:mod.bgColor,color:mod.color,fontWeight:400,fontSize:10}}>{sub}</th>
                ))}
                <th key={mod.key+'_moy'} style={{background:mod.color,color:'white',fontSize:10,fontWeight:600}}>
                  معدل
                </th>
              </>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map(e => (
            <tr key={e.id}>
              <td className="student-name-cell">{e.nom}</td>
              {modules.map(mod => {
                const modVals = mod.subjects.map(s => e.notes[s]).filter(v => v !== undefined);
                const modMoy = modVals.length ? modVals.reduce((a,b)=>a+parseFloat(b),0)/modVals.length : null;
                return (
                  <>
                    {mod.subjects.map(sub => {
                      const v = e.notes[sub];
                      const cls = v < 10 ? 'note-low' : v >= 14 ? 'note-high' : '';
                      return <td key={sub} className={cls}>{v !== undefined ? Number(v).toFixed(2) : '—'}</td>;
                    })}
                    <td key={mod.key+'_moy'} style={{
                      background: mod.bgColor,
                      color: modMoy === null ? '#999' : modMoy >= 10 ? '#1a5c2a' : '#c0392b',
                      fontWeight: 700,
                      fontSize: 12,
                      borderRight: `2px solid ${mod.color}`,
                    }}>
                      {modMoy !== null ? modMoy.toFixed(2) : '—'}
                    </td>
                  </>
                );
              })}
              <td style={{fontWeight:700,color:e.moy>=10?'#1a5c2a':'#c0392b'}}>{e.moy.toFixed(2)}</td>
              <td>
                <div className="action-btns">
                  <button className="btn-icon" title="تعديل" onClick={() => onEdit(e)}>✏️</button>
                  <button className="btn-icon" title="حذف" onClick={() => onDelete(e)} style={{color:'var(--red)'}}>🗑️</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ══════════════════════════
   App principal
══════════════════════════ */
export default function App() {
  const [annees, setAnnees] = useState([]);
  const [selectedAnnee, setSelectedAnnee] = useState(null);
  const [newAnneeLabel, setNewAnneeLabel] = useState('');
  const [year, setYear] = useState(1);
  const [eleves, setEleves] = useState([]);
  const [nameInput, setNameInput] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [currentName, setCurrentName] = useState('');
  const [editingEleve, setEditingEleve] = useState(null);
  const [activeTab, setActiveTab] = useState('ranking');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [globalError, setGlobalError] = useState('');

  // Charger les années au démarrage
  useEffect(() => {
    fetchAnnees().then(data => {
      setAnnees(data);
      if (data.length > 0) setSelectedAnnee(data[0]);
    }).catch(() => setGlobalError('❌ Erreur de connexion Supabase — vérifiez vos clés dans supabase.js'));
  }, []);

  // Charger les élèves quand annee ou niveau change
  useEffect(() => {
    if (!selectedAnnee) return;
    setLoading(true);
    setEleves([]);
    fetchEleves(selectedAnnee.id, year)
      .then(data => setEleves(data))
      .catch(() => setGlobalError('❌ Erreur lors du chargement des élèves'))
      .finally(() => setLoading(false));
  }, [selectedAnnee, year]);

  const handleAddAnnee = async () => {
    const label = newAnneeLabel.trim();
    if (!label) return;
    try {
      const created = await createAnnee(label);
      setAnnees(prev => [created, ...prev]);
      setSelectedAnnee(created);
      setNewAnneeLabel('');
    } catch (e) {
      setGlobalError('❌ Erreur: ' + (e.message || 'année déjà existante'));
    }
  };

  const handleDeleteAnnee = async () => {
    if (!selectedAnnee) return;
    if (!window.confirm(`حذف السنة "${selectedAnnee.label}" وكل بياناتها؟`)) return;
    try {
      await deleteAnnee(selectedAnnee.id);
      const remaining = annees.filter(a => a.id !== selectedAnnee.id);
      setAnnees(remaining);
      setSelectedAnnee(remaining[0] || null);
    } catch (e) { setGlobalError('❌ Erreur suppression année'); }
  };

  const handleShowAddForm = () => {
    const name = nameInput.trim();
    if (!name) { setFormError('الرجاء إدخال اسم التلميذ'); return; }
    if (eleves.some(e => e.nom === name)) { setFormError('هذا الاسم موجود مسبقاً'); return; }
    setFormError(''); setCurrentName(name); setShowAddForm(true);
  };

  const handleSaveNew = useCallback(async (notes) => {
    setSaving(true);
    try {
      const created = await createEleve({ nom: currentName, niveau: year, anneeId: selectedAnnee.id, notes });
      setEleves(prev => [...prev, created]);
      setShowAddForm(false); setNameInput(''); setCurrentName('');
    } catch (e) { setGlobalError('❌ Erreur lors de l\'ajout: ' + (e.message || '')); }
    finally { setSaving(false); }
  }, [currentName, year, selectedAnnee]);

  const handleSaveEdit = useCallback(async (notes) => {
    setSaving(true);
    try {
      await updateEleveNotes({ eleveId: editingEleve.id, notes });
      setEleves(prev => prev.map(e => e.id === editingEleve.id ? { ...e, notes } : e));
      setEditingEleve(null);
    } catch (e) { setGlobalError('❌ Erreur lors de la mise à jour'); }
    finally { setSaving(false); }
  }, [editingEleve]);

  const handleDelete = async (eleve) => {
    if (!window.confirm(`حذف التلميذ "${eleve.nom}"؟`)) return;
    try {
      await deleteEleve(eleve.id);
      setEleves(prev => prev.filter(e => e.id !== eleve.id));
    } catch (e) { setGlobalError('❌ Erreur lors de la suppression'); }
  };

  return (
    <div className="app">
      {/* Header */}
      <div className="header">
        <h1>🏫 نظام حساب المعدلات المدرسية</h1>
        <p>إدارة نقاط التلاميذ — البيانات محفوظة في قاعدة البيانات</p>
      </div>

      {globalError && (
        <div style={{background:'#fdecea',border:'1px solid #f5a7a0',borderRadius:8,padding:'10px 16px',marginBottom:12,color:'#7b241c',fontSize:13,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          {globalError}
          <button style={{background:'none',border:'none',cursor:'pointer',color:'#7b241c',fontWeight:700}} onClick={() => setGlobalError('')}>✕</button>
        </div>
      )}

      {/* Barre années scolaires */}
      <div className="annee-bar">
        <label>السنة الدراسية:</label>
        <div className="annee-tabs">
          {annees.map(a => (
            <button key={a.id} className={`annee-tab${selectedAnnee?.id === a.id ? ' active' : ''}`} onClick={() => setSelectedAnnee(a)}>
              {a.label}
            </button>
          ))}
          {annees.length === 0 && <span style={{fontSize:13,color:'var(--text-muted)'}}>لا توجد سنوات — أضف سنة أولاً</span>}
        </div>
        <div className="new-annee-form">
          <input
            type="text" placeholder="2024-2025"
            value={newAnneeLabel}
            onChange={e => setNewAnneeLabel(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAddAnnee()}
          />
          <button className="btn btn-primary btn-sm" onClick={handleAddAnnee}>إضافة ＋</button>
          {selectedAnnee && (
            <button className="btn btn-danger btn-sm" onClick={handleDeleteAnnee} title="حذف السنة">🗑️</button>
          )}
        </div>
      </div>

      {selectedAnnee ? (
        <>
          {/* Controls */}
          <div className="controls">
            <label>المستوى:</label>
            <select value={year} onChange={e => { setYear(parseInt(e.target.value)); setShowAddForm(false); setNameInput(''); }}>
              {[1,2,3,4,5,6].map(y => <option key={y} value={y}>{YEAR_LABELS[y]}</option>)}
            </select>
            <label style={{marginRight:8}}>اسم التلميذ:</label>
            <input
              className="name-input" type="text" placeholder="أدخل اسم التلميذ..."
              value={nameInput}
              onChange={e => { setNameInput(e.target.value); setFormError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleShowAddForm()}
            />
            <button className="btn btn-primary" onClick={handleShowAddForm} disabled={loading}>إضافة تلميذ ＋</button>
            {formError && <span className="error-msg">{formError}</span>}
          </div>

          {/* Formulaire ajout */}
          {showAddForm && (
            <div className="student-form">
              <div className="form-header">
                <h3>نقاط التلميذ: <span style={{color:'var(--blue)'}}>{currentName}</span></h3>
                <button className="btn btn-sm" onClick={() => { setShowAddForm(false); setNameInput(''); }}>إلغاء ✕</button>
              </div>
              <StudentForm year={year} onSave={handleSaveNew} onCancel={() => { setShowAddForm(false); setNameInput(''); }} saving={saving} />
            </div>
          )}

          {/* Tabs */}
          <div className="tab-bar">
            <button className={`tab-btn${activeTab==='ranking'?' active':''}`} onClick={() => setActiveTab('ranking')}>🏆 الترتيب العام</button>
            <button className={`tab-btn${activeTab==='notes'?' active':''}`} onClick={() => setActiveTab('notes')}>📋 جدول النقاط</button>
          </div>

          <div className="tab-content">
            {loading ? (
              <div className="loading"><div className="spinner"></div>جارٍ التحميل...</div>
            ) : activeTab === 'ranking' ? (
              <RankingTab eleves={eleves} year={year} onEdit={setEditingEleve} onDelete={handleDelete} />
            ) : (
              <NotesTab eleves={eleves} year={year} onEdit={setEditingEleve} onDelete={handleDelete} />
            )}
          </div>
        </>
      ) : (
        <div className="empty-state" style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:12,margin:'1rem 0'}}>
          <div className="icon">📅</div>
          <p>أضف سنة دراسية للبدء</p>
          <p style={{fontSize:12,marginTop:4,color:'#9ca3af'}}>مثال: 2024-2025</p>
        </div>
      )}

      {/* Modal édition */}
      {editingEleve && (
        <EditModal
          eleve={editingEleve}
          year={year}
          onSave={handleSaveEdit}
          onClose={() => setEditingEleve(null)}
          saving={saving}
        />
      )}

      <div style={{textAlign:'center',color:'#9ca3af',fontSize:11,marginTop:'1rem'}}>
        البيانات محفوظة في Supabase ☁️
      </div>
    </div>
  );
}
