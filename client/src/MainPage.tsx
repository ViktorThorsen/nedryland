import React, { useState, type CSSProperties } from 'react';

// --- STYLES (Nedry Theme) - Samma som du hade ---
const styles: { [key: string]: CSSProperties } = {
  container: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100vw',
    height: '100vh',
    backgroundColor: '#000000',
    color: '#00ff00',
    fontFamily: '"VT323", monospace',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textShadow: '0 0 5px #00ff00',
    overflow: 'hidden',
  },
  scanlinesOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))',
    backgroundSize: '100% 4px, 3px 100%',
    pointerEvents: 'none',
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
    color: '#ff3333',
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
    color: 'yellow'
  },
  loggedInView: {
    textAlign: 'center',
    animation: 'pulse 2s infinite'
  }
};

// --- COMPONENT ---

const MainPage: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [token, setToken] = useState<string | null>(null); // Ny state för token
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(""); // Nollställ gamla fel

    try {
        // HÄR KOPPLAR VI TILL DIN .NET BACKEND
        const response = await fetch("http://localhost:5000/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            // --- SUCCÉ! ---
            const data = await response.json();
            
            // 1. Spara token i React State så vi kan visa "Admin Sidan"
            setToken(data.token);
            
            // 2. Spara i sessionStorage (Detta möjliggör XSS-stöld senare!)
            sessionStorage.setItem("authToken", data.token);

            // Nollställ försök
            setAttempts(0);
        } else {
            // --- FEL LÖSENORD ---
            setAttempts(prev => prev + 1);
            if (attempts >= 2) {
                setErrorMsg("AH AH AH! YOU DIDN'T SAY THE MAGIC WORD!");
            } else {
                setErrorMsg(`ACCESS DENIED. FAILED ATTEMPT ${attempts + 1}/3`);
            }
        }

    } catch (err) {
        console.error(err);
        setErrorMsg("SYSTEM FAILURE: CANNOT CONNECT TO MAINFRAME (Backend offline?)");
    }
  };

  const handleLogout = () => {
      setToken(null);
      sessionStorage.removeItem("authToken");
      setUsername("");
      setPassword("");
      setAttempts(0);
      setErrorMsg("");
  };

  return (
    <div style={styles.container}>
      <div style={styles.scanlinesOverlay}></div>

      <div style={styles.terminalWindow}>
        
        {/* VIEW 1: OM VI ÄR INLOGGADE */}
        {token ? (
            <div style={styles.loggedInView}>
                <h1 style={{...styles.header, borderBottom: 'none'}}>SYSTEM SECURITY GRID</h1>
                <h2 style={{color: 'white'}}>WELCOME, {username.toUpperCase()}</h2>
                <p>SECURITY LEVEL: ADMIN</p>
                <br/>
                <p style={{fontSize: '0.8rem', color: '#555'}}>TOKEN: {token.substring(0, 15)}...</p>
                <br/>
                <button style={styles.button} onClick={handleLogout}>LOG OFF</button>
            </div>
        ) : (
            // VIEW 2: LOGIN FORMULÄR
            <>
                <h1 style={styles.header}>NEDRY SYSTEM SECURITY</h1>
                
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
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#ffffff'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#00ff00'}
                >
                    EXECUTE
                </button>
                </form>

                {/* VISA FELMEDDELANDEN / MAGIC WORD */}
                {errorMsg && (
                    <div style={styles.magicWord}>
                        {errorMsg}
                    </div>
                )}
            </>
        )}
      </div>
    </div>
  );
};

export default MainPage;