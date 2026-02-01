import { useState, useCallback } from 'react'

// Word list URLs by language code
const WORD_LIST_URLS = {
  en: 'https://raw.githubusercontent.com/dwyl/english-words/master/words_alpha.txt',
  es: 'https://raw.githubusercontent.com/words/an-array-of-spanish-words/master/index.json',
  fr: 'https://raw.githubusercontent.com/words/an-array-of-french-words/master/index.json',
  de: 'https://raw.githubusercontent.com/words/an-array-of-german-words/master/index.json',
}

function App() {
  const [inputWord, setInputWord] = useState('')
  const [slots, setSlots] = useState([]) // Array of { letter, isFixed }
  const [solutions, setSolutions] = useState([])
  const [showSolutions, setShowSolutions] = useState(false)
  const [loadingSolutions, setLoadingSolutions] = useState(false)
  const [wordCache, setWordCache] = useState(null)

  // Check if a word can be made from available letters
  const canMakeWord = (word, availableLetters) => {
    const letterCount = {}
    for (const letter of availableLetters) {
      letterCount[letter] = (letterCount[letter] || 0) + 1
    }
    
    for (const letter of word.toUpperCase()) {
      if (!letterCount[letter] || letterCount[letter] === 0) {
        return false
      }
      letterCount[letter]--
    }
    return true
  }

  // Get browser language code
  const getBrowserLanguage = () => {
    const lang = navigator.language || navigator.userLanguage || 'en'
    return lang.split('-')[0].toLowerCase()
  }

  // Fetch word list for language
  const fetchWordList = async () => {
    const lang = getBrowserLanguage()
    const url = WORD_LIST_URLS[lang] || WORD_LIST_URLS.en
    
    const response = await fetch(url)
    const text = await response.text()
    
    // Parse based on format (JSON array or newline-separated)
    if (url.endsWith('.json')) {
      return JSON.parse(text)
    }
    return text.split('\n').map(w => w.trim()).filter(w => w.length > 0)
  }

  // Find all valid words from the letters
  const findSolutions = async () => {
    setLoadingSolutions(true)
    setShowSolutions(true)
    
    try {
      let words = wordCache
      if (!words) {
        words = await fetchWordList()
        setWordCache(words)
      }
      
      const letters = inputWord.toUpperCase().split('')
      const minLength = 2
      
      const validWords = words
        .filter(word => word.length >= minLength && word.length <= letters.length)
        .filter(word => canMakeWord(word, letters))
        .map(word => word.toUpperCase())
        .filter((word, index, self) => self.indexOf(word) === index) // Remove duplicates
        .sort((a, b) => b.length - a.length || a.localeCompare(b)) // Sort by length desc, then alphabetically
      
      setSolutions(validWords)
    } catch {
      setSolutions(['Error loading dictionary. Please try again.'])
    }
    
    setLoadingSolutions(false)
  }

  const shuffleSlots = (currentSlots) => {
    // Get all unfixed letters
    const unfixedLetters = currentSlots
      .filter(slot => !slot.isFixed)
      .map(slot => slot.letter)
    
    // Shuffle the unfixed letters
    for (let i = unfixedLetters.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[unfixedLetters[i], unfixedLetters[j]] = [unfixedLetters[j], unfixedLetters[i]]
    }
    
    // Rebuild slots: fixed letters stay, unfixed get shuffled letters
    let unfixedIdx = 0
    return currentSlots.map(slot => {
      if (slot.isFixed) {
        return slot
      }
      return { letter: unfixedLetters[unfixedIdx++], isFixed: false }
    })
  }

  const handleSubmit = useCallback((e) => {
    e.preventDefault()
    if (inputWord.trim()) {
      const letterArray = inputWord.trim().toUpperCase().split('')
      const initialSlots = letterArray.map(letter => ({ letter, isFixed: false }))
      setSlots(initialSlots)
    }
  }, [inputWord])

  const handleShuffle = useCallback(() => {
    setSlots(prev => shuffleSlots(prev))
  }, [])

  const handleClear = useCallback(() => {
    setInputWord('')
    setSlots([])
    setSolutions([])
    setShowSolutions(false)
  }, [])

  const handleSlotClick = useCallback((index) => {
    setSlots(prev => {
      const newSlots = [...prev]
      newSlots[index] = { ...newSlots[index], isFixed: !newSlots[index].isFixed }
      return newSlots
    })
  }, [])

  return (
    <div className="app">
      <h1>Word Scrambler</h1>
      
      <form onSubmit={handleSubmit} className="input-section">
        <input
          type="text"
          value={inputWord}
          onChange={(e) => setInputWord(e.target.value)}
          placeholder="Enter a word..."
          maxLength={20}
          className="word-input"
        />
        <button type="submit" className="btn btn-done">
          Done
        </button>
      </form>

      {slots.length > 0 && (
        <div className="scramble-section">
          <p className="help-text">Click a letter to fix/unfix it in place</p>
          
          <div className="letter-row">
            {slots.map((slot, index) => (
              <div
                key={index}
                className={`letter-tile ${slot.isFixed ? 'fixed' : 'unfixed'}`}
                onClick={() => handleSlotClick(index)}
              >
                {slot.letter}
                <span className="slot-number">{index + 1}</span>
              </div>
            ))}
          </div>

          <div className="button-group">
            <button onClick={handleShuffle} className="btn btn-shuffle">
              Shuffle
            </button>
            <button onClick={handleClear} className="btn btn-clear">
              Clear
            </button>
          </div>

          <button 
            onClick={findSolutions} 
            className="btn btn-solutions"
            disabled={loadingSolutions}
          >
            {loadingSolutions ? 'Loading...' : 'Show Solutions'}
          </button>

          {showSolutions && (
            <div className="solutions-panel">
              <div className="solutions-header">
                <h3>Possible Words ({solutions.length})</h3>
                <button 
                  className="close-btn"
                  onClick={() => setShowSolutions(false)}
                >
                  ×
                </button>
              </div>
              <div className="solutions-list">
                {solutions.length === 0 && !loadingSolutions && (
                  <p className="no-solutions">No words found</p>
                )}
                {solutions.map((word, index) => (
                  <span key={index} className="solution-word">
                    {word}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default App
