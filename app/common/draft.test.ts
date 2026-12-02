import { describe, expect, test } from 'vitest'
import { isResponseCode } from './response'
import {
  continueStep,
  draftHasContent,
  draftIsStarted,
  draftMatchesMode,
  emptyDraft,
  missingTestSampleDrafts,
  reorderDrafts,
  sanitizeDraft,
  testSampleDrafts,
} from './draft'

describe('brouillon', () => {
  test('ignore un brouillon cassé et borne l’étape', () => {
    expect(sanitizeDraft(null)).toBeNull()
    const draft = sanitizeDraft({
      step: 99,
      consent: 'oui',
      latitude: 400,
      longitude: 2.5,
      answers: { commune: 'Centre', people: [{ age: 'nope', drive: 'oui' }] },
    })
    expect(draft?.code && isResponseCode(draft.code)).toBe(true)
    expect(sanitizeDraft({ ...draft, code: 'ab12-cd34' })?.code).toBe('AB12-CD34')
    expect(draft?.consent).toBe(false)
    expect(isResponseCode(emptyDraft().code)).toBe(true)
    expect(draft?.latitude).toBeNull()
    expect(draft?.longitude).toBe(2.5)
    expect(draft?.answers.commune).toBe('Centre')
    expect(draft?.answers.people[0]?.age).toBe('')
    expect(draft?.answers.people[0]?.drive).toBe('oui')
    expect(draft && draft.step).toBeLessThan(20)
    const household = sanitizeDraft({ step: 4, answers: { commune: 'Pontarlier' } })
    expect(household?.step).toBe(4)
    const consent = sanitizeDraft({ step: 3, answers: { commune: 'Pontarlier' } })
    expect(consent?.step).toBe(2)
    const current = sanitizeDraft({ step: 4, answers: { commune: 'Pontarlier', visits: [] } })
    expect(current?.step).toBe(3)
    const contact = sanitizeDraft({ step: 10, answers: { commune: 'Pontarlier', visits: [] } })
    expect(contact?.step).toBe(16)
    const kept = sanitizeDraft({ step: 10, answers: { commune: 'Pontarlier', visits: [], handicap: '' } })
    expect(kept?.step).toBe(15)
    const shifted = sanitizeDraft({
      step: 11,
      answers: { visits: [], handicap: '', difficulties: {}, lifeChoices: { selected: [] } },
    })
    expect(shifted?.step).toBe(14)
    const stayed = sanitizeDraft({
      step: 11,
      answers: { visits: [], handicap: '', difficulties: {}, lifeChoices: { selected: [] }, modeReasons: { selected: [], note: '' } },
    })
    expect(stayed?.step).toBe(10)
    const barriers = sanitizeDraft({
      step: 12,
      answers: { visits: [], handicap: '', difficulties: {}, lifeChoices: { selected: [] }, modeReasons: { selected: [], note: '' } },
    })
    expect(barriers?.step).toBe(14)
    const keptBarrier = sanitizeDraft({
      step: 12,
      answers: {
        visits: [],
        handicap: '',
        difficulties: {},
        lifeChoices: { selected: [] },
        modeReasons: { selected: [], note: '' },
        modeBarriers: { selected: [], note: '' },
      },
    })
    expect(keptBarrier?.step).toBe(12)
    const walk = sanitizeDraft({
      step: 13,
      answers: {
        visits: [],
        handicap: '',
        difficulties: {},
        lifeChoices: { selected: [] },
        modeReasons: { selected: [], note: '' },
        modeBarriers: { selected: [], note: '' },
      },
    })
    expect(walk?.step).toBe(14)
    const keptWalk = sanitizeDraft({
      step: 13,
      answers: {
        visits: [],
        handicap: '',
        difficulties: {},
        lifeChoices: { selected: [] },
        modeReasons: { selected: [], note: '' },
        modeBarriers: { selected: [], note: '' },
        walkDistance: { choice: '', note: '' },
      },
    })
    expect(keptWalk?.step).toBe(13)
    const offers = sanitizeDraft({ step: 9, answers: { commune: 'Pontarlier', visits: [], handicap: '' } })
    expect(offers?.step).toBe(9)
    const same = sanitizeDraft({ step: 9, answers: { commune: 'Pontarlier', visits: [], handicap: '', difficulties: { groups: [] } } })
    expect(same?.step).toBe(8)
    const review = sanitizeDraft({
      step: 18,
      answers: {
        visits: [],
        handicap: '',
        difficulties: {},
        lifeChoices: { selected: [] },
        modeReasons: { selected: [], note: '' },
        modeConditions: { selected: [], note: '' },
        modeBarriers: { selected: [], note: '' },
        walkDistance: { choice: '', note: '' },
      },
    })
    expect(review?.step).toBe(18)
    const closing = sanitizeDraft({
      step: 18,
      answers: {
        visits: [],
        handicap: '',
        difficulties: {},
        lifeChoices: { selected: [] },
        modeReasons: { selected: [], note: '' },
        modeConditions: { selected: [], note: '' },
        modeBarriers: { selected: [], note: '' },
        walkDistance: { choice: '', note: '' },
        closingNote: '',
      },
    })
    expect(closing?.step).toBe(17)
    const samples = testSampleDrafts(['PAUL-0001', 'JEAN-0002', 'LEAS-0003', 'GERA-0004'])
    expect(samples.map((draft) => `${draft.answers.civilite} ${draft.answers.prenom} ${draft.answers.nom}`)).toEqual([
      'madame Paule Auchon',
      'monsieur Jean Neymar',
      'madame Léa Slalomée',
      'monsieur Gérard Menvussa',
    ])
    expect(samples.map((draft) => draft.answers.commune)).toEqual(['Pontarlier', 'Métabief', 'Arçon', 'Levier'])
    expect(samples[1]?.answers.adresse).toBe('9bis Pl. Xavier Authier')
    expect(samples[1]?.answers.complement).toBe('Appartement 12A')
    expect(samples[0]?.answers.complement).toBe('')
    expect(samples[2]?.answers.adresse).toBe('5 Rue du Mont Girod')
    expect(samples.every((draft) => draft.test && draftHasContent(draft))).toBe(true)
    const again = missingTestSampleDrafts(samples, ['PAUL-0001', 'JEAN-0002', 'LEAS-0003', 'GERA-0004'])
    expect(again).toEqual([])
    const missing = missingTestSampleDrafts([samples[0]!], ['NEUF-0005', 'NEUF-0006', 'NEUF-0007', 'NEUF-0008'])
    expect(missing.map((draft) => draft.answers.prenom)).toEqual(['Jean', 'Léa', 'Gérard'])
    expect(missing[0]?.code).toBe('NEUF-0005')
    expect(draftIsStarted(emptyDraft())).toBe(false)
    expect(draftHasContent(emptyDraft())).toBe(false)
    expect(sanitizeDraft({ ...draft, test: true })?.test).toBe(true)
    expect(emptyDraft().test).toBe(false)
    expect(draft && draftIsStarted(draft)).toBe(true)
    expect(draft && draftHasContent({ ...draft, step: 3, answers: emptyDraft().answers })).toBe(false)
    expect(draft && draftHasContent(draft)).toBe(true)
    expect(draftMatchesMode({ test: true }, true)).toBe(true)
    expect(draftMatchesMode({ test: false }, true)).toBe(false)
    expect(draftMatchesMode({ test: true }, false)).toBe(false)
  })

  test('depuis l’accueil, une fiche en préparation s’ouvre sur la visite', () => {
    const early = sanitizeDraft({ step: 1, answers: { prenom: 'Ada', commune: 'Pontarlier' } })
    expect(early && continueStep(early)).toBe(2)
    const started = sanitizeDraft({ step: 7, answers: { prenom: 'Ada', visits: [], handicap: '', difficulties: { groups: [] }, lifeChoices: { selected: [] }, modeReasons: { selected: [] } } })
    expect(started && continueStep(started)).toBe(6)
    const merged = sanitizeDraft({ step: 2, addressWithCommune: true, answers: { visits: [] } })
    expect(merged?.step).toBe(2)
    const split = sanitizeDraft({ step: 2, answers: { visits: [] } })
    expect(split?.step).toBe(1)
  })

  test('réordonne les fiches choisies et laisse les autres à leur place', () => {
    const drafts = ['AAAA-0001', 'BBBB-0002', 'CCCC-0003', 'DDDD-0004'].map((code) => ({ ...emptyDraft(), code }))
    expect(reorderDrafts(drafts, ['CCCC-0003', 'AAAA-0001', 'DDDD-0004', 'BBBB-0002']).map((draft) => draft.code)).toEqual([
      'CCCC-0003',
      'AAAA-0001',
      'DDDD-0004',
      'BBBB-0002',
    ])
    expect(reorderDrafts(drafts, ['DDDD-0004', 'AAAA-0001']).map((draft) => draft.code)).toEqual([
      'DDDD-0004',
      'BBBB-0002',
      'CCCC-0003',
      'AAAA-0001',
    ])
    expect(reorderDrafts(drafts, drafts.map((draft) => draft.code))).toBe(drafts)
    expect(reorderDrafts(drafts, ['AAAA-0001'])).toBe(drafts)
    expect(reorderDrafts(drafts, ['ZZZZ-9999', 'AAAA-0001', 'BBBB-0002', 'CCCC-0003'])).toBe(drafts)
  })
})
