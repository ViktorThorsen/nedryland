import React, { useState, type CSSProperties } from 'react';

// --- STYLES (Nedry Theme) ---
// Vi definierar CSS här för att hålla allt i en fil för enkelhetens skull.
// I ett riktigt projekt hade detta legat i en CSS-fil.

const styles: { [key: string]: CSSProperties } = {
  container: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: '#000000',
    color: '#00ff00', // Terminal green
    fontFamily: '"VT323", monospace', // Det viktiga retro-typsnittet
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textShadow: '0 0 5px #00ff00', // Ger texten en "glöd"
    overflow: 'hidden',
  },
  // Simulerar scanlines på en gammal CRT-skärm
  scanlinesOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))',
    backgroundSize: '100% 4px, 3px 100%',
    pointerEvents: 'none', // Så man kan klicka igenom den
    zIndex: 10,
  },
  terminalWindow: {
    border: '3px solid #00ff00',
    padding: '30px',
    backgroundColor: 'rgba(0, 20, 0, 0.8)',
    maxWidth: '500px',
    width: '90%',
    boxShadow: '0 0 20px rgba(0, 255, 0, 0.5)',
    position: 'relative',
    zIndex: 20,
  },
  header: {
    fontSize: '2.5rem',
    marginBottom: '20px',
    textAlign: 'center',
    letterSpacing: '2px',
    borderBottom: '2px solid #00ff00',
    paddingBottom: '10px',
  },
  warningText: {
    color: '#ff3333', // Röd varningsfärg
    textShadow: '0 0 5px #ff3333',
    textAlign: 'center',
    marginBottom: '20px',
    fontSize: '1.2rem',
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  formGroup: {
    marginBottom: '20px',
    display: 'flex',
    flexDirection: 'column',
  },
  label: {
    marginBottom: '5px',
    fontSize: '1.5rem',
  },
  input: {
    backgroundColor: '#000000',
    border: '2px solid #00ff00',
    color: '#00ff00',
    fontFamily: '"VT323", monospace',
    fontSize: '1.5rem',
    padding: '10px',
    outline: 'none',
    boxShadow: 'inset 0 0 10px rgba(0,255,0,0.3)',
  },
  button: {
    width: '100%',
    padding: '15px',
    backgroundColor: '#00ff00',
    color: '#000000',
    border: 'none',
    fontFamily: '"VT323", monospace',
    fontSize: '1.8rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    textTransform: 'uppercase',
    boxShadow: '0 0 10px #00ff00',
  },
  magicWord: {
    marginTop: '20px',
    textAlign: 'center',
    fontSize: '1.2rem',
    fontStyle: 'italic',
    opacity: 0.8,
  }
};


// --- COMPONENT ---

const MainPage: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [attempts, setAttempts] = useState(0);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // För hack-övningen: Vi simulerar att det alltid misslyckas först
    // för att få fram "Magic Word"-känslan.
    setAttempts(prev => prev + 1);
    
    if (attempts >= 2) {
        alert("AH AH AH! YOU DIDN'T SAY THE MAGIC WORD!");
    } else {
        alert(`ACCESS DENIED. FAILED ATTEMPT ${attempts + 1}/3`);
    }
    
    // I verkligheten skulle du anropa din backend här:
    // axios.post("...", { username, password }) ...
  };

  return (
    <div style={styles.container}>
      {/* Scanline overlay för CRT-effekt */}
      <div style={styles.scanlinesOverlay}></div>

      <div style={styles.terminalWindow}>
        <h1 style={styles.header}>JURASSIC PARK SYSTEM SECURITY</h1>
        
        <div style={styles.warningText}>
          *** UNAUTHORIZED ACCESS IS STRICTLY PROHIBITED ***
        </div>

        <form onSubmit={handleLogin}>
          <div style={styles.formGroup}>
            <label style={styles.label} htmlFor="username">USER ID:</label>
            <input
              id="username"
              type="text"
              style={styles.input}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
              autoFocus
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label} htmlFor="password">ACCESS CODE:</label>
            <input
              id="password"
              type="password"
              style={styles.input}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" style={styles.button}
            // En liten kul detalj: ändra texten vid hover (kräver dock riktig CSS för att funka bra)
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#00ff00'}
          >
            EXECUTE
          </button>
        </form>

        {attempts > 0 && (
             <div style={styles.magicWord}>
                "Uh uh uh! You didn't say the magic word!"
             </div>
        )}
      </div>
    </div>
  );
};

export default MainPage;