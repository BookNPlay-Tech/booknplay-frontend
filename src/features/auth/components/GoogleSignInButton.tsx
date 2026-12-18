import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { env } from '../../../config/env'
import { useGoogleLogin } from '../hooks/useGoogleLogin'
import { getErrorMessage } from '../lib/errors'
import { getPostAuthRedirect } from '../lib/redirect'

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
  }): void
  renderButton(parent: HTMLElement, options: Record<string, unknown>): void
}

type GoogleWindow = Window & {
  google?: {
    accounts?: {
      id?: GoogleAccountsId
    }
  }
}

const SCRIPT_ID = 'google-identity-services'
let scriptPromise: Promise<void> | null = null

function loadGoogleScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  if ((window as GoogleWindow).google?.accounts?.id) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(
      SCRIPT_ID,
    ) as HTMLScriptElement | null

    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => {
          scriptPromise = null
          reject(new Error('Failed to load Google Identity Services.'))
        },
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.id = SCRIPT_ID
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.addEventListener('load', () => resolve(), { once: true })
    script.addEventListener(
      'error',
      () => {
        scriptPromise = null
        script.remove()
        reject(new Error('Failed to load Google Identity Services.'))
      },
      { once: true },
    )
    document.head.appendChild(script)
  })

  return scriptPromise
}

export function GoogleSignInButton() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const busyRef = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { mutateAsync } = useGoogleLogin()

  useEffect(() => {
    const clientId = env.googleClientId
    const container = containerRef.current
    if (!clientId || !container) return

    let cancelled = false

    const handleCredential = async (credential: string) => {
      if (busyRef.current) return
      busyRef.current = true
      setError(null)

      try {
        const result = await mutateAsync(credential)
        if (cancelled) return

        if (result.linkRequired) {
          navigate('/login', {
            replace: true,
            state: {
              from: getPostAuthRedirect(location.state),
              googleLinkNotice: result.linkRequired.message,
            },
          })
          return
        }

        if (!result.session) {
          throw new Error('Google sign-in did not return a session.')
        }

        const target = result.session.isNewUser
          ? '/complete-profile'
          : getPostAuthRedirect(location.state)
        navigate(target, { replace: true })
      } catch (credentialError) {
        if (!cancelled) {
          setError(
            getErrorMessage(
              credentialError,
              'Google sign-in failed. Please try again.',
            ),
          )
        }
      } finally {
        busyRef.current = false
      }
    }

    loadGoogleScript()
      .then(() => {
        if (cancelled) return

        const googleId = (window as GoogleWindow).google?.accounts?.id
        if (!googleId) {
          setError('Google sign-in could not be loaded.')
          return
        }

        googleId.initialize({
          client_id: clientId,
          callback: (response) => {
            if (cancelled) return
            if (response.credential) {
              void handleCredential(response.credential)
            } else {
              setError('Google sign-in did not return a credential.')
            }
          },
        })

        container.innerHTML = ''
        const width = Math.max(
          200,
          Math.min(400, Math.floor(container.clientWidth || 360)),
        )
        googleId.renderButton(container, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          logo_alignment: 'center',
          width,
        })
      })
      .catch(() => {
        if (!cancelled) {
          setError('Google sign-in could not be loaded. Please try again.')
        }
      })

    return () => {
      cancelled = true
      container.innerHTML = ''
    }
  }, [location.state, mutateAsync, navigate])

  return (
    <div className="auth-google">
      <div ref={containerRef} className="auth-google-slot" />
      {error ? (
        <p className="auth-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
