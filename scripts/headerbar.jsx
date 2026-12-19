/* Standard DHIS2 header bar, for DHIS2 2.41 only. From 2.42 the global shell provides it. */
import { HeaderBar } from '@dhis2-ui/header-bar'
import { Provider } from '@dhis2/app-runtime'
import React from 'react'
import { createRoot } from 'react-dom/client'

window.CLRHeaderBar = {
    mount: (el, { baseUrl, apiVersion, appName }) =>
        createRoot(el).render(
            <Provider config={{ baseUrl, apiVersion, appName }}>
                <HeaderBar appName={appName} />
            </Provider>
        ),
}
