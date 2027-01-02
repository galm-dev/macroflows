import { Show } from 'solid-js'

import { APP_VERSION } from '~/app-version'
import { Button } from '~/sections/common/components/buttons/Button'
import { isPrereleaseVersion, toStableUrl } from '~/shared/config/stableVersion'

/**
 * Way out of a fatal error in a canary or rc build: reopens the current page
 * in the stable version. Renders nothing in stable builds.
 */
export function SwitchToStablePrompt() {
  return (
    <Show when={isPrereleaseVersion(APP_VERSION)}>
      <div role="alert" class="mb-6 rounded-lg border border-gray-700 p-4">
        <p class="font-bold">
          Ocorreu um erro nesta versão de testes ({APP_VERSION})
        </p>
        <p class="mt-1 text-sm text-gray-300">
          Você pode abrir esta mesma página na versão estável. Talvez seja
          necessário entrar novamente.
        </p>
        <Button
          type="button"
          class="btn-primary mt-3"
          onClick={() => {
            // Read on click: the router may update the address after the error.
            window.location.href = toStableUrl(window.location)
          }}
        >
          Trocar de versão
        </Button>
      </div>
    </Show>
  )
}
