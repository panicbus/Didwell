/** Stands in for the model: lines that share words sit close together. */
export function wordVectors(texts: string[]): number[][] {
  return texts.map((text) => {
    const vector = new Array<number>(512).fill(0)
    for (const word of text.toLowerCase().match(/[a-z]+/g) ?? []) {
      if (word === 'classification') continue
      let hash = 0
      for (const letter of word) hash = (hash * 31 + letter.charCodeAt(0)) % vector.length
      vector[hash]! += 1
    }
    const length = Math.hypot(...vector) || 1
    return vector.map((x) => x / length)
  })
}
