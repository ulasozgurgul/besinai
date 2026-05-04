'use client'

import { useState, useEffect, CSSProperties } from 'react'
import { Profile, Meal, NutritionData } from '@/lib/types'
import { saveProfile, loadProfile, getMeals, addMeal, deleteMeal, getDateKey, calcTDEE } from '@/lib/storage'

type Screen = 'setup' | 'main' | 'add'
type Tab = 'ozet' | 'ogunler' | 'mikro'

const MEAL_TYPES = ['Kahvaltı', 'Öğle yemeği', 'Akşam yemeği', 'Ara öğün']
const R = 'var(--radius)'

function dateLabel(offset: number) {
  if (offset === 0) return 'Bugün'
  if (offset === -1) return 'Dün'
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
}

function sumNutrition(meals: Meal[]): NutritionData {
  const keys: (keyof NutritionData)[] = ['kcal','protein','karb','yag','lif','kalsiyum','demir','magnezyum','potasyum','vitC','vitD','vitB12','vitA']
  const t: NutritionData = { kcal:0,protein:0,karb:0,yag:0,lif:0,kalsiyum:0,demir:0,magnezyum:0,potasyum:0,vitC:0,vitD:0,vitB12:0,vitA:0,ozet:'' }
  for (const m of meals) for (const k of keys) (t[k] as number) += (m.data[k] as number) || 0
  return t
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('setup')
  const [tab, setTab] = useState<Tab>('ozet')
  const [profile, setProfile] = useState<Profile | null>(null)
  const [dayOffset, setDayOffset] = useState(0)
  const [meals, setMeals] = useState<Meal[]>([])
  const [analyzing, setAnalyzing] = useState(false)
  const [pendingMeal, setPendingMeal] = useState<NutritionData | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoBase64, setPhotoBase64] = useState<string | null>(null)
  const [photoType, setPhotoType] = useState('image/jpeg')
  const [foodText, setFoodText] = useState('')
  const [mealType, setMealType] = useState(MEAL_TYPES[0])
  const [analyzeError, setAnalyzeError] = useState('')
  const [yas, setYas] = useState('')
  const [boy, setBoy] = useState('')
  const [kilo, setKilo] = useState('')
  const [cinsiyet, setCinsiyet] = useState<'erkek' | 'kadin' | ''>('')
  const [aktivite, setAktivite] = useState<number | null>(null)
  const [hedef, setHedef] = useState<'lose' | 'keep' | 'gain' | ''>('')

  useEffect(() => {
    const p = loadProfile()
    if (p) { setProfile(p); setScreen('main') }
  }, [])

  useEffect(() => {
    if (screen === 'main') setMeals(getMeals(getDateKey(dayOffset)))
  }, [screen, dayOffset])

  function handleSetup() {
    if (!yas || !boy || !kilo || !cinsiyet || !aktivite || !hedef) { alert('Lütfen tüm alanları doldur!'); return }
    const base = { yas: +yas, boy: +boy, kilo: +kilo, cinsiyet: cinsiyet as 'erkek' | 'kadin', aktivite, hedef: hedef as 'lose'|'keep'|'gain' }
    const tdee = calcTDEE(base)
    const p: Profile = { ...base, tdee, protein: Math.round(+kilo * 1.8), karb: Math.round((tdee * 0.45) / 4), yag: Math.round((tdee * 0.3) / 9), lif: cinsiyet === 'erkek' ? 38 : 25 }
    saveProfile(p); setProfile(p); setScreen('main')
  }

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return
    setPhotoType(file.type || 'image/jpeg')
    const reader = new FileReader()
    reader.onload = (ev) => {
      const result = ev.target?.result as string
      setPhotoPreview(result); setPhotoBase64(result.split(',')[1])
    }
    reader.readAsDataURL(file)
  }

  async function analyze() {
    if (!foodText && !photoBase64) { alert('Yiyecek yaz veya fotoğraf yükle!'); return }
    setAnalyzing(true); setAnalyzeError(''); setPendingMeal(null)
    try {
      const res = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ food: foodText, imageBase64: photoBase64, imageType: photoType }) })
      const json = await res.json()
      if (!json.success) throw new Error(json.error)
      setPendingMeal(json.data)
    } catch (e: unknown) { setAnalyzeError(e instanceof Error ? e.message : 'Hata oluştu') }
    setAnalyzing(false)
  }

  function saveMeal() {
    if (!pendingMeal) return
    const meal: Meal = { id: Date.now().toString(), label: mealType + (foodText ? ' — ' + foodText : photoBase64 ? ' — fotoğraftan' : ''), mealType, data: pendingMeal, timestamp: Date.now() }
    const dk = getDateKey(dayOffset)
    addMeal(dk, meal); setMeals(getMeals(dk))
    setFoodText(''); setPhotoBase64(null); setPhotoPreview(null); setPendingMeal(null)
    setScreen('main'); setTab('ogunler')
  }

  function handleDeleteMeal(id: string) {
    deleteMeal(getDateKey(dayOffset), id); setMeals(getMeals(getDateKey(dayOffset)))
  }

  function openAdd() {
    setFoodText(''); setPhotoBase64(null); setPhotoPreview(null); setPendingMeal(null); setAnalyzeError(''); setScreen('add')
  }

  const tot = sumNutrition(meals)

  if (screen === 'setup') return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingTop: 'calc(var(--safe-top) + 24px)', paddingBottom: 'calc(var(--safe-bottom) + 24px)', paddingLeft: 20, paddingRight: 20, maxWidth: 480, margin: '0 auto' }} className="screen-enter">
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5 }}>Besin<span style={{ color: 'var(--green)' }}>AI</span></div>
        <div style={{ fontSize: 14, color: 'var(--text2)', marginTop: 4 }}>Kişisel beslenme asistanın</div>
      </div>
      <Sec title="Bilgilerin">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 14 }}>
          {[['Yaş', yas, setYas, '25'],['Boy cm', boy, setBoy, '175'],['Kilo kg', kilo, setKilo, '70']].map(([l,v,fn,ph]) => (
            <div key={l as string}><div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>{l as string}</div><input type="number" value={v as string} onChange={e => (fn as (v:string)=>void)(e.target.value)} placeholder={ph as string} style={{ width: '100%', height: 42, background: 'var(--bg3)', border: '0.5px solid var(--border2)', borderRadius: 10, padding: '0 10px', color: 'var(--text)', fontSize: 15, textAlign: 'center' }} /></div>
          ))}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 6 }}>Cinsiyet</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Opt sel={cinsiyet==='erkek'} onClick={() => setCinsiyet('erkek')}>Erkek</Opt>
          <Opt sel={cinsiyet==='kadin'} onClick={() => setCinsiyet('kadin')}>Kadın</Opt>
        </div>
      </Sec>
      <Sec title="Aktivite seviyesi">
        {[[1.2,'Hareketsiz — masa başı iş'],[1.375,'Az aktif — haftada 1-3 gün'],[1.55,'Orta aktif — haftada 3-5 gün'],[1.725,'Çok aktif — haftada 6-7 gün']].map(([v,l]) => (
          <Opt key={v as number} sel={aktivite===v} onClick={() => setAktivite(v as number)} full>{l as string}</Opt>
        ))}
      </Sec>
      <Sec title="Hedef">
        <Opt sel={hedef==='lose'} onClick={() => setHedef('lose')} full>Kilo vermek</Opt>
        <Opt sel={hedef==='keep'} onClick={() => setHedef('keep')} full>Kiloyu korumak</Opt>
        <Opt sel={hedef==='gain'} onClick={() => setHedef('gain')} full>Kilo almak / kas yapmak</Opt>
      </Sec>
      <Pbtn onClick={handleSetup}>Başla →</Pbtn>
    </div>
  )

  if (screen === 'add') return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', paddingTop: 'calc(var(--safe-top) + 16px)', paddingBottom: 'calc(var(--safe-bottom) + 24px)' }} className="screen-enter">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 20px 14px', borderBottom: '0.5px solid var(--border)' }}>
        <button onClick={() => setScreen('main')} style={nbtn}>← Geri</button>
        <div style={{ fontSize: 15, fontWeight: 500 }}>Öğün Ekle</div>
        <div style={{ width: 70 }} />
      </div>
      <div style={{ padding: '16px 16px', overflowY: 'auto' }}>
        <Sec title="Fotoğraf yükle">
          <label htmlFor="photo-input" style={{ display: 'block', border: '1px dashed var(--border2)', borderRadius: 12, padding: '20px', textAlign: 'center', cursor: 'pointer' }}>
            {photoPreview ? <img src={photoPreview} alt="preview" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8 }} /> : <>
              <div style={{ fontSize: 32, marginBottom: 6 }}>📷</div>
              <div style={{ fontSize: 13, color: 'var(--text2)' }}>Fotoğraf çek veya galeriden seç</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3 }}>AI otomatik analiz eder</div>
            </>}
          </label>
          <input id="photo-input" type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{ display: 'none' }} />
        </Sec>
        <Sec title="Veya metin gir">
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 5 }}>Öğün</div>
            <select value={mealType} onChange={e => setMealType(e.target.value)} style={{ width: '100%', height: 42, background: 'var(--bg3)', border: '0.5px solid var(--border2)', borderRadius: 10, padding: '0 12px', color: 'var(--text)', fontSize: 15 }}>
              {MEAL_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 5 }}>Ne yedin?</div>
            <input type="text" value={foodText} onChange={e => setFoodText(e.target.value)} placeholder="örn: 2 yumurta, 1 dilim ekmek..." onKeyDown={e => e.key === 'Enter' && analyze()} style={{ width: '100%', height: 42, background: 'var(--bg3)', border: '0.5px solid var(--border2)', borderRadius: 10, padding: '0 12px', color: 'var(--text)', fontSize: 15 }} />
          </div>
        </Sec>
        <Pbtn onClick={analyze} disabled={analyzing}>
          {analyzing ? <span>Analiz ediliyor...</span> : 'Analiz Et'}
        </Pbtn>
        {analyzeError && <div style={{ background: '#2a1010', border: '0.5px solid #5a2020', borderRadius: 10, padding: '12px 14px', fontSize: 13, color: '#ff8080', marginTop: 12 }}>Hata: {analyzeError}</div>}
        {pendingMeal && (
          <div style={{ background: 'var(--bg2)', border: '0.5px solid var(--border)', borderRadius: R, padding: 16, marginTop: 12 }} className="fade-in">
            <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>Analiz Sonucu</div>
            <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: -1, marginBottom: 10 }}>{Math.round(pendingMeal.kcal)} <span style={{ fontSize: 15, color: 'var(--text2)', fontWeight: 400 }}>kcal</span></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 12 }}>
              {[['Protein', pendingMeal.protein, 'var(--blue)'],['Karbonhidrat', pendingMeal.karb, 'var(--amber)'],['Yağ', pendingMeal.yag, 'var(--pink)']].map(([l,v,c]) => (
                <div key={l as string} style={{ background: 'var(--bg3)', borderRadius: 10, padding: '10px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 16, fontWeight: 500, color: c as string }}>{Math.round(v as number)}g</div>
                  <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2 }}>{l as string}</div>
                </div>
              ))}
            </div>
            {pendingMeal.ozet && <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6, marginBottom: 14 }}>{pendingMeal.ozet}</div>}
            <Pbtn onClick={saveMeal}>Kaydet</Pbtn>
          </div>
        )}
      </div>
    </div>
  )

  // MAIN SCREEN
  const rem = profile!.tdee - Math.round(tot.kcal)
  const pct = Math.min(100, Math.round((tot.kcal / profile!.tdee) * 100))

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ paddingTop: 'calc(var(--safe-top) + 16px)', paddingLeft: 20, paddingRight: 20, paddingBottom: 12, borderBottom: '0.5px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 20, fontWeight: 500, letterSpacing: -0.3 }}>Besin<span style={{ color: 'var(--green)' }}>AI</span></div>
        <button onClick={() => setScreen('setup')} style={nbtn}>Profil</button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', borderBottom: '0.5px solid var(--border)' }}>
        <button onClick={() => setDayOffset(dayOffset - 1)} style={dnbtn}>‹</button>
        <span style={{ flex: 1, textAlign: 'center', fontSize: 14, fontWeight: 500 }}>{dateLabel(dayOffset)}</span>
        <button onClick={() => setDayOffset(Math.min(0, dayOffset + 1))} style={{ ...dnbtn, opacity: dayOffset === 0 ? 0.3 : 1 }}>›</button>
      </div>
      <div style={{ display: 'flex', gap: 4, padding: '10px 16px', borderBottom: '0.5px solid var(--border)' }}>
        {(['ozet','ogunler','mikro'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{ flex:1, padding:'8px 0', fontSize:13, borderRadius:10, border:'none', background: tab===t ? 'var(--bg3)' : 'transparent', color: tab===t ? 'var(--text)' : 'var(--text2)', fontWeight: tab===t ? 500 : 400 }}>
            {t === 'ozet' ? 'Özet' : t === 'ogunler' ? 'Öğünler' : 'Mikro'}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 14px', paddingBottom: 'calc(var(--safe-bottom) + 90px)' }} className="screen-enter">
        {tab === 'ozet' && <>
          <div style={{ background: 'var(--bg2)', border: '0.5px solid var(--border)', borderRadius: R, padding: '18px 18px 14px', marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 2 }}>Günlük kalori</div>
                <div style={{ fontSize: 36, fontWeight: 500, letterSpacing: -1, lineHeight: 1 }}>{Math.round(tot.kcal)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 2 }}>Hedef</div>
                <div style={{ fontSize: 20, fontWeight: 500, color: 'var(--green)' }}>{profile!.tdee}</div>
              </div>
            </div>
            <div style={{ height: 6, background: 'rgba(255,255,255,0.08)', borderRadius: 3, marginBottom: 6 }}>
              <div style={{ height: 6, borderRadius: 3, background: rem < 0 ? 'var(--red)' : 'var(--green)', width: pct + '%', transition: 'width 0.5s cubic-bezier(0.22,1,0.36,1)' }} />
            </div>
            <div style={{ fontSize: 12, color: 'var(--text2)' }}>{rem > 0 ? `${rem} kcal kaldı` : `${Math.abs(rem)} kcal aşıldı`}</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8, marginBottom: 12 }}>
            {[['Protein', tot.protein, profile!.protein, 'var(--blue)'],['Karb.', tot.karb, profile!.karb, 'var(--amber)'],['Yağ', tot.yag, profile!.yag, 'var(--pink)'],['Lif', tot.lif, profile!.lif, 'var(--green)']].map(([l,v,t,c]) => (
              <div key={l as string} style={{ background: 'var(--bg2)', border: '0.5px solid var(--border)', borderRadius: 12, padding: '10px 8px', textAlign: 'center' }}>
                <div style={{ fontSize: 16, fontWeight: 500, letterSpacing: -0.3 }}>{Math.round(v as number)}g</div>
                <div style={{ fontSize: 10, color: 'var(--text2)', marginTop: 2, marginBottom: 5 }}>{l as string}</div>
                <div style={{ height: 3, background: 'rgba(255,255,255,0.08)', borderRadius: 2 }}>
                  <div style={{ height: 3, borderRadius: 2, background: c as string, width: Math.min(100, Math.round((v as number) / (t as number) * 100)) + '%' }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ background: 'var(--bg2)', border: '0.5px solid var(--border)', borderRadius: R, padding: '14px 16px' }}>
            <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Makro hedefler</div>
            {[['Protein', tot.protein, profile!.protein, 'var(--blue)'],['Karbonhidrat', tot.karb, profile!.karb, 'var(--amber)'],['Yağ', tot.yag, profile!.yag, 'var(--pink)'],['Lif', tot.lif, profile!.lif, 'var(--green)']].map(([l,v,t,c]) => {
              const p = Math.min(100, Math.round((v as number) / (t as number) * 100))
              return (
                <div key={l as string} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 9 }}>
                  <div style={{ fontSize: 12, color: 'var(--text2)', width: 90, flexShrink: 0 }}>{l as string}</div>
                  <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.07)', borderRadius: 2 }}>
                    <div style={{ height: 4, borderRadius: 2, background: c as string, width: p + '%', transition: 'width 0.5s' }} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', width: 60, textAlign: 'right', fontFamily: 'var(--mono)', flexShrink: 0 }}>{Math.round(v as number)}/{t as number}g</div>
                </div>
              )
            })}
          </div>
        </>}

        {tab === 'ogunler' && (meals.length === 0
          ? <div style={{ textAlign: 'center', color: 'var(--text2)', fontSize: 14, paddingTop: 56 }}>Bugün henüz öğün eklenmedi</div>
          : meals.map(m => (
            <div key={m.id} style={{ background: 'var(--bg2)', border: '0.5px solid var(--border)', borderRadius: R, padding: '14px 16px', marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                <div style={{ fontSize: 14, fontWeight: 500, maxWidth: '70%', lineHeight: 1.4 }}>{m.label}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--green)' }}>{Math.round(m.data.kcal)} kcal</span>
                  <button onClick={() => handleDeleteMeal(m.id)} style={{ background: 'none', border: 'none', color: 'var(--text3)', fontSize: 22, padding: 0, lineHeight: 1 }}>×</button>
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: m.data.ozet ? 5 : 0 }}>P:{Math.round(m.data.protein)}g · K:{Math.round(m.data.karb)}g · Y:{Math.round(m.data.yag)}g · Lif:{Math.round(m.data.lif)}g</div>
              {m.data.ozet && <div style={{ fontSize: 12, color: 'var(--text3)', lineHeight: 1.5 }}>{m.data.ozet}</div>}
            </div>
          ))
        )}

        {tab === 'mikro' && <>
          {[
            { title: 'Mineraller', items: [['Kalsiyum', tot.kalsiyum, 1000, 'mg'],['Demir', tot.demir, 18, 'mg'],['Magnezyum', tot.magnezyum, 400, 'mg'],['Potasyum', tot.potasyum, 3500, 'mg']] },
            { title: 'Vitaminler', items: [['Vit. C', tot.vitC, 75, 'mg'],['Vit. D', tot.vitD, 15, 'mcg'],['Vit. B12', tot.vitB12, 2.4, 'mcg'],['Vit. A', tot.vitA, 700, 'mcg']] },
          ].map(sec => (
            <div key={sec.title} style={{ background: 'var(--bg2)', border: '0.5px solid var(--border)', borderRadius: R, padding: '14px 16px', marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>{sec.title}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {sec.items.map(([n,v,t,u]) => {
                  const val = Math.round((v as number) * 10) / 10
                  const ok = val >= (t as number)
                  const p = Math.min(100, Math.round(val / (t as number) * 100))
                  return (
                    <div key={n as string} style={{ background: 'var(--bg3)', borderRadius: 10, padding: '10px 12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 5 }}>
                        <span style={{ fontSize: 12, color: 'var(--text2)' }}>{n as string}</span>
                        <span style={{ fontSize: 10, background: ok ? 'rgba(29,158,117,0.15)' : 'rgba(239,159,39,0.15)', color: ok ? 'var(--green)' : 'var(--amber)', padding: '1px 6px', borderRadius: 20, fontWeight: 500 }}>{ok ? '✓' : p + '%'}</span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 500, fontFamily: 'var(--mono)' }}>{val}{u as string}</div>
                      <div style={{ height: 2, background: 'rgba(255,255,255,0.06)', borderRadius: 1, marginTop: 6 }}>
                        <div style={{ height: 2, borderRadius: 1, background: ok ? 'var(--green)' : 'var(--amber)', width: p + '%' }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </>}
      </div>

      <div style={{ position: 'fixed', bottom: 'calc(var(--safe-bottom) + 24px)', right: 24, zIndex: 50 }}>
        <button onClick={openAdd} style={{ width: 58, height: 58, borderRadius: 29, background: 'var(--green)', border: 'none', color: 'white', fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 24px rgba(29,158,117,0.45)' }}>+</button>
      </div>
    </div>
  )
}

function Sec({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--bg2)', border: '0.5px solid var(--border)', borderRadius: 'var(--radius)', padding: '14px 16px', marginBottom: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text2)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>{title}</div>
      {children}
    </div>
  )
}

function Opt({ sel, onClick, children, full }: { sel: boolean; onClick: () => void; children: React.ReactNode; full?: boolean }) {
  return (
    <button onClick={onClick} style={{ width: '100%', display: 'block', textAlign: 'left', padding: '11px 14px', marginBottom: full ? 6 : 0, background: sel ? 'rgba(29,158,117,0.12)' : 'var(--bg3)', border: sel ? '1.5px solid var(--green)' : '0.5px solid var(--border2)', borderRadius: 10, color: sel ? '#a0f0d0' : 'var(--text)', fontSize: 14, fontWeight: sel ? 500 : 400 }}>
      {children}
    </button>
  )
}

function Pbtn({ onClick, children, disabled }: { onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{ width: '100%', padding: '14px', background: disabled ? '#1a4a38' : 'var(--green)', color: 'white', border: 'none', borderRadius: 12, fontSize: 15, fontWeight: 500, cursor: disabled ? 'not-allowed' : 'pointer' }}>
      {children}
    </button>
  )
}

const nbtn: CSSProperties = { background: 'var(--bg3)', border: 'none', color: 'var(--text2)', borderRadius: 20, padding: '6px 14px', fontSize: 13 }
const dnbtn: CSSProperties = { background: 'var(--bg3)', border: 'none', color: 'var(--text2)', borderRadius: 8, width: 30, height: 30, fontSize: 16, cursor: 'pointer' }
