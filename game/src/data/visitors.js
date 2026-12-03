// Eight kinds of visitor walk in at the coach gate. wants: what they look for (weights);
// purse: how far over the fair price they will still pay; qty: how many they buy.

export const VISITOR_KINDS = {
  villager: { id: 'villager', name: 'Villager', color: '#4f7cac', share: 3.0, purse: 1.15, qty: [1, 2], wants: { jars: 0.6, cakes: 0.3, tea: 0.25, apples: 0.2 } },
  child: { id: 'child', name: 'Child', color: '#e2694f', share: 1.4, purse: 0.95, qty: [1, 2], wants: { cakes: 1.0, tea: 0.1 } },
  pilgrim: { id: 'pilgrim', name: 'Pilgrim', color: '#8a6db1', share: 1.2, purse: 1.1, qty: [2, 4], wants: { candles: 0.9, jars: 0.25 } },
  noble: { id: 'noble', name: 'Noble', color: '#b8333b', share: 0.5, purse: 1.9, qty: [1, 3], wants: { mead: 0.9, tea: 0.4, jars: 0.3 }, coach: true },
  herbalist: { id: 'herbalist', name: 'Herbalist', color: '#4c9a64', share: 0.8, purse: 1.3, qty: [2, 3], wants: { jars: 0.8, candles: 0.15 } },
  baker: { id: 'baker', name: 'Town baker', color: '#d9a04a', share: 0.6, purse: 1.05, qty: [3, 6], wants: { jars: 1.0 } },
  traveller: { id: 'traveller', name: 'Traveller', color: '#3d8f9a', share: 1.3, purse: 1.35, qty: [1, 2], wants: { tea: 0.8, cakes: 0.5, mead: 0.25 }, coach: true },
  monk: { id: 'monk', name: 'Abbey monk', color: '#7a5a3a', share: 0.7, purse: 1.0, qty: [2, 5], wants: { candles: 0.7, mead: 0.4 } },
};

export const FIRST_NAMES = ['Ada', 'Bram', 'Cress', 'Dot', 'Edwy', 'Fen', 'Gilly', 'Hob', 'Ivo', 'Jory', 'Kit', 'Lark', 'Mabel', 'Ned', 'Orla',
  'Pip', 'Quill', 'Rook', 'Sorrel', 'Tam', 'Una', 'Vetch', 'Wren', 'Yarrow', 'Bess', 'Colm', 'Dilys', 'Elric', 'Flora', 'Gus'];

export const MOODS = ['delighted', 'happy', 'fine', 'cross'];
