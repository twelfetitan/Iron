import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/**
 * Root HTML template for Expo Web.
 * Ensures proper mobile viewport scaling and prevents horizontal overflow
 * caused by intrinsic HTML <input> / flex sizing on small screens.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body, #root {
                width: 100%;
                max-width: 100%;
                overflow-x: hidden;
                -webkit-text-size-adjust: 100%;
              }
              *, *::before, *::after {
                box-sizing: border-box;
              }
              input, textarea, select {
                min-width: 0;
                max-width: 100%;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
