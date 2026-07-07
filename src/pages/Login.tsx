import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import styles from './Login.module.css';

type Stage = 'email' | 'code';

export default function Login() {
  const [stage, setStage] = useState<Stage>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSendCode = async () => {
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: { shouldCreateUser: true },
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setEmail(trimmed);
    setStage('code');
  };

  const onVerify = async () => {
    setError(null);
    const token = code.trim();
    if (token.length < 6) {
      setError('Enter the code from your email.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email',
    });
    setBusy(false);
    if (err) {
      setError(err.message);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <p className={styles.eyebrow}>SUB · TOGGLE</p>
        <h1 className={styles.title}>
          {stage === 'email' ? 'Sign in' : 'Enter code'}
        </h1>
        <p className={styles.subtitle}>
          {stage === 'email'
            ? 'We send a one-time code to your email.'
            : `Code sent to ${email}. Check your inbox.`}
        </p>

        {stage === 'email' ? (
          <div className={styles.inputWrap}>
            <input
              className={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              autoCapitalize="none"
              disabled={busy}
              onKeyDown={(e) => { if (e.key === 'Enter') void onSendCode(); }}
            />
          </div>
        ) : (
          <div className={styles.inputWrap}>
            <input
              className={`${styles.input} ${styles.codeInput}`}
              type="text"
              inputMode="numeric"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              autoComplete="one-time-code"
              maxLength={10}
              disabled={busy}
              onKeyDown={(e) => { if (e.key === 'Enter') void onVerify(); }}
            />
          </div>
        )}

        {error ? <p className={styles.errorText}>{error}</p> : null}

        <button
          className={`${styles.primaryBtn} ${busy ? styles.primaryBtnDisabled : ''}`}
          onClick={() => void (stage === 'email' ? onSendCode() : onVerify())}
          disabled={busy}
        >
          {busy ? 'WORKING…' : stage === 'email' ? 'SEND CODE' : 'VERIFY'}
        </button>

        {stage === 'code' ? (
          <button
            className={styles.secondaryLink}
            onClick={() => { setStage('email'); setCode(''); setError(null); }}
            disabled={busy}
          >
            Use a different email
          </button>
        ) : null}
      </div>
    </div>
  );
}
