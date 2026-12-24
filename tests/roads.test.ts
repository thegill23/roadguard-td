import { describe, expect, it } from 'vitest'
import { CHAPTERS } from '../src/game/chapters'
import {
  allPortalsReachFortress,
  applyRoadOffer,
  boardFromMap,
  generateRoadOffers,
  validateBoard,
} from '../src/game/roads'

describe('road placement and connectivity', () => {
  it('starts every chapter with a continuous portal-to-fortress route', () => {
    for (const chapter of CHAPTERS) {
      const board = boardFromMap(chapter.map)
      expect(allPortalsReachFortress(board)).toBe(true)
      expect(validateBoard(board).ok).toBe(true)
    }
  })

  it('offers legal tiles and keeps every portal connected after placement', () => {
    const board = boardFromMap(CHAPTERS[0]!.map)
    const offers = generateRoadOffers(board, 3)
    expect(offers.length).toBeGreaterThan(0)
    for (const offer of offers) {
      const next = applyRoadOffer(board, offer)
      expect(validateBoard(next).ok).toBe(true)
      expect(allPortalsReachFortress(next)).toBe(true)
      if (offer.kind !== 'pads') {
        expect(offer.previewLength).toBeGreaterThan(offer.previousLength)
      }
    }
  })

  it('can grow the road across an empty pad without breaking the route', () => {
    const board = boardFromMap(CHAPTERS[0]!.map)
    const offers = generateRoadOffers(board, 4)
    const grown = offers.find((offer) => offer.kind !== 'pads')
    expect(grown).toBeTruthy()
    const next = applyRoadOffer(board, grown!)
    expect(validateBoard(next).ok).toBe(true)
    expect(next.routes[0]!.length).toBeGreaterThan(board.routes[0]!.length)
  })

  it('rejects a broken route', () => {
    const board = boardFromMap(CHAPTERS[0]!.map)
    board.routes[0] = board.routes[0]!.slice(0, 3)
    expect(allPortalsReachFortress(board)).toBe(false)
  })
})
