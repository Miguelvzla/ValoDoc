import { UserManager, WebStorageStateStore, type User as OidcUser } from 'oidc-client-ts'

const kcUrl = import.meta.env.VITE_KEYCLOAK_URL
const realm = import.meta.env.VITE_KEYCLOAK_REALM
const clientId = import.meta.env.VITE_KEYCLOAK_CLIENT_ID

export const isOidcEnabled = Boolean(kcUrl && realm && clientId)

export const userManager: UserManager | null = isOidcEnabled
  ? new UserManager({
      authority: `${kcUrl}/realms/${realm}`,
      client_id: clientId!,
      redirect_uri: `${window.location.origin}/auth/callback`,
      post_logout_redirect_uri: `${window.location.origin}/login`,
      response_type: 'code',
      scope: 'openid profile email',
      // ID token ya trae email/name/preferred_username; evitamos la call
      // a /userinfo porque Keycloak 25 devuelve JWT firmado en vez de JSON
      // y oidc-client-ts rechaza el content-type.
      loadUserInfo: false,
      automaticSilentRenew: true,
      userStore: new WebStorageStateStore({ store: window.localStorage }),
    })
  : null

export type { OidcUser }
