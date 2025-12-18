import React, { useState, useEffect, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';

const styles: { [key: string]: CSSProperties } = {
    container: { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', backgroundColor: '#001100', color: '#00ff00', fontFamily: '"VT323", monospace', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px', boxSizing: 'border-box' },
    header: { width: '100%', maxWidth: '800px', borderBottom: '2px solid #00ff00', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' },
    content: { border: '1px solid #00ff00', padding: '20px', width: '100%', maxWidth: '800px', backgroundColor: 'rgba(0,0,0,0.8)', flex: 1, overflowY: 'auto' },
    button: { padding: '10px 20px', backgroundColor: '#00ff00', color: '#000000', border: 'none', fontWeight: 'bold', cursor: 'pointer', fontFamily: 'inherit', fontSize: '1.2rem' },
    input: { backgroundColor: '#000000', border: '1px solid #00ff00', color: '#00ff00', padding: '10px', width: '100%', fontFamily: 'inherit', fontSize: '1.2rem', marginBottom: '10px', boxSizing: 'border-box' },
    msgBox: { border: '1px dashed #00ff00', padding: '15px', margin: '10px 0', backgroundColor: '#002200' }
};

const ControlPanel: React.FC = () => {
  const navigate = useNavigate();
  const [role, setRole] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  
  // State för Hacker (Skicka attack)
  const [reqMsg, setReqMsg] = useState("");
  
  // State för Offer (Läsa attack)
  const [messages, setMessages] = useState<string[]>([]);

  useEffect(() => {
      const storedToken = sessionStorage.getItem("authToken");
      const storedRole = sessionStorage.getItem("role");

      if (!storedToken) {
          navigate("/"); // Sparka ut om man inte är inloggad
      } else {
          setToken(storedToken);
          setRole(storedRole);

          // Om offret (Admin/Nedry) loggar in -> Hämta XSS-fällorna från DB
          if (storedRole === 'admin') {
              // Byt IP här med!
              fetch("https://localhost:7001/admin/messages")
                .then(r => r.json()).then(setMessages).catch(console.error);
          }
      }
  }, [navigate]);

  const handleLogout = () => {
      sessionStorage.clear();
      navigate("/");
  };

  const sendOverride = async () => {
      // Skicka attacken till DB
      await fetch("https://localhost:7001/request-access", { 
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: reqMsg })
      });
      alert("Request transmitted to System Administrator.");
      setReqMsg("");
  };

  if (!token) return null;

  return (
    <div style={styles.container}>
        <div style={styles.header}>
            <h1 style={{margin: 0}}>JP SYSTEM CONTROL</h1>
            <div>
                <span style={{marginRight: '15px'}}>USER: {role?.toUpperCase()}</span>
                <button style={styles.button} onClick={handleLogout}>LOGOUT</button>
            </div>
        </div>

        <div style={styles.content}>
            {role === 'sysop' ? (
                // --- VIEW: ARNOLD (HACKER) ---
                <div>
                    <h2 style={{color: 'orange', marginTop: 0}}>⚠ CRITICAL FAILURE DETECTED</h2>
                    <p>Main power grid: OFFLINE</p>
                    <p>Park Fences: DISABLED</p>
                    <p>Raptor Pen: OPEN</p>
                    <hr style={{borderColor: '#00ff00', margin: '20px 0'}}/>
                    
                    <h3>REQUEST EMERGENCY OVERRIDE</h3>
                    <p>You will only get acces once a admin logins to the system and approves your application.</p>
                    <p>Enter justification for Admin approval:</p>
                    
                    {/* HÄR SKRIVER HACKERN SIN KOD */}
                    <textarea 
                        style={{...styles.input, height: '120px'}} 
                        value={reqMsg} onChange={e => setReqMsg(e.target.value)} 
                        placeholder="Reason for access..."
                    />
                    <button style={styles.button} onClick={sendOverride}>TRANSMIT REQUEST</button>
                </div>
            ) : (
                // --- VIEW: NEDRY (OFFER) ---
                <div>
                    <h2 style={{color: '#00ffff', marginTop: 0}}>ADMINISTRATIVE ALERTS</h2>
                    <p>Security Level: GOD MODE</p>
                    <p>Listening on encrypted channels...</p>
                    <hr style={{borderColor: '#00ff00', margin: '20px 0'}}/>
                    
                    <h3>INCOMING REQUESTS:</h3>
                    {messages.length === 0 ? <p>No pending messages.</p> : (
                        messages.map((m, i) => (
                            <div key={i} style={styles.msgBox}>
                                <p style={{margin: '0 0 10px 0', color: '#888', fontSize: '0.8rem'}}>TICKET #{i + 1000}</p>
                                <div dangerouslySetInnerHTML={{ __html: m }} />
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    </div>
  );
};

export default ControlPanel;