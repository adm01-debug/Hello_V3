# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: screenshots.spec.ts >> Etapa 270/271 — telas internas em largura de celular >> captura 5 telas em 3 larguras e mede transbordo horizontal
- Location: tests/e2e/screenshots.spec.ts:77:3

# Error details

```
Error: transbordo horizontal: a página ou o conteúdo passou da largura da tela

expect(received).toEqual(expected) // deep equality

- Expected  -   1
+ Received  + 494

- Array []
+ Array [
+   Object {
+     "conteudo": 241,
+     "culpados": Array [
+       Object {
+         "ancestrais": Array [
+           "div[41..41 0w static/visible]",
+           "div.recharts-responsive-container[41..606 565w static/visible]",
+           "div.h-[300px].transition-opacity.duration-300[41..606 565w static/visible]",
+           "div.card-content.p-6.pt-0[17..630 613w relative/visible]",
+           "div.rounded-xl.border.bg-card[16..631 615w static/visible]",
+         ],
+         "el": "div.recharts-wrapper[41..606 565w relative/visible]",
+         "fronteira": true,
+         "largura": 565,
+         "recortado": true,
+         "texto": "RecebidasRealizadas08:0009:0010:0011:001",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Chamadas Hoje12812%vs ontemDuração Média",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Chamadas Ativas330TodosTodos os agentesC",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Volume de ChamadasRecebidasRealizadas08:",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Callbacks AgendadosAgendar CallbackPende",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Chamadas RecentesVer todasCliente Fictíc",
+       },
+       Object {
+         "ancestrais": Array [
+           "div[41..41 0w static/visible]",
+           "div.recharts-responsive-container[41..606 565w static/visible]",
+           "div.h-[300px].transition-opacity.duration-300[41..606 565w static/visible]",
+           "div.card-content.p-6.pt-0[17..630 613w relative/visible]",
+           "div.rounded-xl.border.bg-card[16..631 615w static/visible]",
+         ],
+         "el": "div.recharts-wrapper[41..606 565w relative/visible]",
+         "fronteira": true,
+         "largura": 565,
+         "recortado": false,
+         "texto": "RecebidasRealizadas08:0009:0010:0011:001",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Chamadas Hoje12812%vs ontemDuração Média",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Chamadas Ativas330TodosTodos os agentesC",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Volume de ChamadasRecebidasRealizadas08:",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Callbacks AgendadosAgendar CallbackPende",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[16..374 358w static/visible]",
+           "main.space-y-6.relative.stagger-section[16..374 358w relative/visible]",
+           "div.container.max-w-7xl.py-6[0..390 390w static/visible]",
+           "div.page-enter.flex-1[0..390 390w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[0..390 390w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[16..631 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Chamadas RecentesVer todasCliente Fictíc",
+       },
+     ],
+     "largura": 390,
+     "pagina": 0,
+     "semRecorte": Array [
+       "div.page-enter.flex-1[0..390 390w static/visible] sw=631",
+       "div.container.max-w-7xl.py-6[0..390 390w static/visible] sw=631",
+       "main.space-y-6.relative.stagger-section[16..374 358w relative/visible] sw=615",
+       "div.grid.gap-6[16..374 358w static/visible] sw=615",
+     ],
+     "tela": "discador",
+     "textos": Array [
+       "span[462..577 114w static/hidden] \"Todos os agentes\" [490..549]",
+       "div.inline-flex.items-center.rounded-full[475..589 114w static/visible] \"Em Chamada\" [502..578]",
+       "span.text-xs.text-muted-foreground.flex[537..589 52w static/visible] \"144:12\" [553..589]",
+       "span[462..577 114w static/hidden] \"Todos os agentes\" [490..549]",
+       "div.inline-flex.items-center.rounded-full[475..589 114w static/visible] \"Em Chamada\" [502..578]",
+       "span.text-xs.text-muted-foreground.flex[537..589 52w static/visible] \"144:12\" [553..589]",
+     ],
+   },
+   Object {
+     "conteudo": 155,
+     "culpados": Array [
+       Object {
+         "ancestrais": Array [
+           "div[297..297 0w static/visible]",
+           "div.recharts-responsive-container[297..862 565w static/visible]",
+           "div.h-[300px].transition-opacity.duration-300[297..862 565w static/visible]",
+           "div.card-content.p-6.pt-0[273..886 613w relative/visible]",
+           "div.rounded-xl.border.bg-card[272..887 615w static/visible]",
+         ],
+         "el": "div.recharts-wrapper[297..862 565w relative/visible]",
+         "fronteira": true,
+         "largura": 565,
+         "recortado": true,
+         "texto": "RecebidasRealizadas08:0009:0010:0011:001",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.relative.flex.flex-col[272..752 480w relative/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.flex.items-center.gap-2[683..923 240w static/visible]",
+         "fronteira": true,
+         "largura": 240,
+         "recortado": true,
+         "texto": "Biblioteca de WidgetsCustomizarSincroniz",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Chamadas Hoje12812%vs ontemDuração Média",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Chamadas Ativas330TodosTodos os agentesC",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Volume de ChamadasRecebidasRealizadas08:",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "Callbacks AgendadosAgendar CallbackPende",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": true,
+         "texto": "",
+       },
+       Object {
+         "ancestrais": Array [
+           "div[297..297 0w static/visible]",
+           "div.recharts-responsive-container[297..862 565w static/visible]",
+           "div.h-[300px].transition-opacity.duration-300[297..862 565w static/visible]",
+           "div.card-content.p-6.pt-0[273..886 613w relative/visible]",
+           "div.rounded-xl.border.bg-card[272..887 615w static/visible]",
+         ],
+         "el": "div.recharts-wrapper[297..862 565w relative/visible]",
+         "fronteira": true,
+         "largura": 565,
+         "recortado": false,
+         "texto": "RecebidasRealizadas08:0009:0010:0011:001",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.relative.flex.flex-col[272..752 480w relative/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.flex.items-center.gap-2[683..923 240w static/visible]",
+         "fronteira": true,
+         "largura": 240,
+         "recortado": false,
+         "texto": "Biblioteca de WidgetsCustomizarSincroniz",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Chamadas Hoje12812%vs ontemDuração Média",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Chamadas Ativas330TodosTodos os agentesC",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Volume de ChamadasRecebidasRealizadas08:",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "Callbacks AgendadosAgendar CallbackPende",
+       },
+       Object {
+         "ancestrais": Array [
+           "div.grid.gap-6[272..752 480w static/visible]",
+           "main.space-y-6.relative.stagger-section[272..752 480w relative/visible]",
+           "div.container.max-w-7xl.py-6[256..768 512w static/visible]",
+           "div.page-enter.flex-1[256..768 512w static/visible]",
+           "main.min-w-0.flex-1.overflow-auto[256..768 512w static/auto]",
+         ],
+         "el": "div.relative.transition-all.duration-200[272..887 615w relative/visible]",
+         "fronteira": true,
+         "largura": 615,
+         "recortado": false,
+         "texto": "",
+       },
+     ],
+     "largura": 768,
+     "pagina": 0,
+     "semRecorte": Array [
+       "div.page-enter.flex-1[256..768 512w static/visible] sw=667",
+       "div.container.max-w-7xl.py-6[256..768 512w static/visible] sw=667",
+       "main.space-y-6.relative.stagger-section[272..752 480w relative/visible] sw=651",
+       "div.relative.flex.flex-col[272..752 480w relative/visible] sw=651",
+     ],
+     "tela": "discador",
+     "textos": Array [
+       "button.inline-flex.items-center.justify-center[683..799 116w static/visible] \"Customizar\" [720..786]",
+       "button.inline-flex.items-center.justify-center[807..923 116w static/visible] \"Sincronizar\" [844..910]",
+       "span[718..833 114w static/hidden] \"Todos os agentes\" [746..805]",
+       "button.inline-flex.items-center.justify-center[683..799 116w static/visible] \"Customizar\" [720..786]",
+       "button.inline-flex.items-center.justify-center[807..923 116w static/visible] \"Sincronizar\" [844..910]",
+       "span[718..833 114w static/hidden] \"Todos os agentes\" [746..805]",
+     ],
+   },
+ ]
```

# Page snapshot

```yaml
- generic [active] [ref=f16e1]:
  - generic [ref=f16e2]:
    - region "Notifications (F8)":
      - list
    - region "Notifications alt+T"
    - generic [ref=f16e3]:
      - link "Ir para conteúdo principal" [ref=f16e4] [cursor=pointer]:
        - /url: "#main-content"
      - generic [ref=f16e5]:
        - navigation "Navegação Principal" [ref=f16e8]:
          - generic [ref=f16e9]:
            - generic [ref=f16e15]:
              - generic [aria-hidden] [ref=f16e16]: CallCenter Pro
              - generic [aria-hidden] [ref=f16e17]: Central de Atendimento
            - generic [ref=f16e18]:
              - generic [ref=f16e20]:
                - button "Principal" [expanded] [ref=f16e21] [cursor=pointer]
                - list [ref=f16e26]:
                  - listitem [ref=f16e27]:
                    - link "Discador" [ref=f16e28] [cursor=pointer]:
                      - /url: /
                    - button "Adicionar Discador aos favoritos" [ref=f16e34] [cursor=pointer]
                  - listitem [ref=f16e37]:
                    - link "Dashboard" [ref=f16e38] [cursor=pointer]:
                      - /url: /dashboard
                    - button "Adicionar Dashboard aos favoritos" [ref=f16e45] [cursor=pointer]
                  - listitem [ref=f16e48]:
                    - link "Executivo" [ref=f16e49] [cursor=pointer]:
                      - /url: /executive
                    - button "Adicionar Executivo aos favoritos" [ref=f16e54] [cursor=pointer]
                  - listitem [ref=f16e57]:
                    - link "Impacto Financeiro" [ref=f16e58] [cursor=pointer]:
                      - /url: /financial-impact
                    - button "Adicionar Impacto Financeiro aos favoritos" [ref=f16e63] [cursor=pointer]
                  - listitem [ref=f16e66]:
                    - link "Métricas Fila" [ref=f16e67] [cursor=pointer]:
                      - /url: /queue-dashboard
                    - button "Adicionar Métricas Fila aos favoritos" [ref=f16e71] [cursor=pointer]
                  - listitem [ref=f16e74]:
                    - link "Chamadas" [ref=f16e75] [cursor=pointer]:
                      - /url: /calls
                    - button "Adicionar Chamadas aos favoritos" [ref=f16e79] [cursor=pointer]
                  - listitem [ref=f16e82]:
                    - link "Estacionamento" [ref=f16e83] [cursor=pointer]:
                      - /url: /call-park
                    - button "Adicionar Estacionamento aos favoritos" [ref=f16e88] [cursor=pointer]
                  - listitem [ref=f16e91]:
                    - link "Painel BLF" [ref=f16e92] [cursor=pointer]:
                      - /url: /blf
                    - button "Adicionar Painel BLF aos favoritos" [ref=f16e99] [cursor=pointer]
                  - listitem [ref=f16e102]:
                    - link "Discador Preditivo" [ref=f16e103] [cursor=pointer]:
                      - /url: /dialer
                    - button "Adicionar Discador Preditivo aos favoritos" [ref=f16e109] [cursor=pointer]
                  - listitem [ref=f16e112]:
                    - link "Contatos" [ref=f16e113] [cursor=pointer]:
                      - /url: /contacts
                    - button "Adicionar Contatos aos favoritos" [ref=f16e120] [cursor=pointer]
                  - listitem [ref=f16e123]:
                    - link "Insights" [ref=f16e124] [cursor=pointer]:
                      - /url: /contacts/insights
                    - button "Adicionar Insights aos favoritos" [ref=f16e134] [cursor=pointer]
                  - listitem [ref=f16e137]:
                    - link "Histórico Completo" [ref=f16e138] [cursor=pointer]:
                      - /url: /history
                    - button "Adicionar Histórico Completo aos favoritos" [ref=f16e143] [cursor=pointer]
              - button "CRM" [ref=f16e148] [cursor=pointer]
              - generic [ref=f16e152]:
                - button "Atendimento" [expanded] [ref=f16e153] [cursor=pointer]
                - list [ref=f16e158]:
                  - listitem [ref=f16e159]:
                    - link "Caixa de Entrada" [ref=f16e160] [cursor=pointer]:
                      - /url: /inbox
                    - button "Adicionar Caixa de Entrada aos favoritos" [ref=f16e165] [cursor=pointer]
                  - listitem [ref=f16e168]:
                    - link "Base de Conhecimento" [ref=f16e169] [cursor=pointer]:
                      - /url: /knowledge
                    - button "Adicionar Base de Conhecimento aos favoritos" [ref=f16e173] [cursor=pointer]
                  - listitem [ref=f16e176]:
                    - link "Regras de Roteamento" [ref=f16e177] [cursor=pointer]:
                      - /url: /routing-rules
                    - button "Adicionar Regras de Roteamento aos favoritos" [ref=f16e183] [cursor=pointer]
                  - listitem [ref=f16e186]:
                    - link "Políticas SLA" [ref=f16e187] [cursor=pointer]:
                      - /url: /sla-policies
                    - button "Adicionar Políticas SLA aos favoritos" [ref=f16e192] [cursor=pointer]
                  - listitem [ref=f16e195]:
                    - link "Violações de SLA" [ref=f16e196] [cursor=pointer]:
                      - /url: /sla-violations
                    - button "Adicionar Violações de SLA aos favoritos" [ref=f16e200] [cursor=pointer]
              - button "Ferramentas" [ref=f16e205] [cursor=pointer]
              - button "Segurança" [ref=f16e210] [cursor=pointer]
              - button "Sistema" [ref=f16e215] [cursor=pointer]
              - button "Administração" [ref=f16e220] [cursor=pointer]
            - generic [ref=f16e224]:
              - generic [ref=f16e225]: AF
              - generic [ref=f16e228]:
                - generic [ref=f16e229]: Admin Fictício
                - generic [ref=f16e230]: admin
        - generic [ref=f16e231]:
          - banner [ref=f16e232]:
            - generic [ref=f16e233]:
              - button "Toggle Sidebar" [ref=f16e234] [cursor=pointer]
              - button "Voltar para a página anterior" [ref=f16e236] [cursor=pointer]
              - navigation "Navegação estrutural" [ref=f16e238]:
                - list [ref=f16e239]:
                  - listitem [ref=f16e240]:
                    - link "Ir para página inicial" [ref=f16e241] [cursor=pointer]:
                      - /url: /
                      - generic [ref=f16e245]: Início
                  - listitem [aria-hidden] [ref=f16e246]
                  - listitem [ref=f16e249]:
                    - generic [ref=f16e250]: Dashboard Executivo
              - button "Buscar no sistema (Ctrl+K)" [ref=f16e252] [cursor=pointer]:
                - generic [ref=f16e256]: Buscar...
                - generic:
                  - generic: ⌘
                  - text: K
            - generic [ref=f16e257]:
              - generic [ref=f16e258]:
                - button "Mudar para tema claro" [ref=f16e259] [cursor=pointer]
                - button "Escolher skin" [ref=f16e260] [cursor=pointer]
              - button "Notificações" [ref=f16e261] [cursor=pointer]
              - button "Alertas de contatos" [ref=f16e262] [cursor=pointer]
          - main [ref=f16e263]:
            - generic [ref=f16e266]:
              - generic [ref=f16e267]:
                - generic [ref=f16e268]:
                  - heading "Dashboard Executivo" [level=1] [ref=f16e269]
                  - paragraph [ref=f16e270]: Visão consolidada de todas as métricas do call center
                - generic [ref=f16e271]:
                  - generic [ref=f16e272]: "Atualizado: 11:43:41"
                  - combobox [ref=f16e282] [cursor=pointer]:
                    - generic: Últimos 7 dias
              - generic [ref=f16e285]:
                - generic [ref=f16e286]:
                  - heading "Total de Chamadas" [level=3] [ref=f16e288]
                  - generic [ref=f16e291]:
                    - generic [ref=f16e292]: "12"
                    - generic [ref=f16e293]:
                      - generic [ref=f16e294]: vs últimos 7 dias
                      - generic "Sem variação" [ref=f16e295]: "--"
                - generic [ref=f16e296]:
                  - heading "Agentes Ativos" [level=3] [ref=f16e298]
                  - generic [ref=f16e304]:
                    - generic [ref=f16e305]: "2"
                    - paragraph [ref=f16e306]: Atendendo chamadas
                - generic [ref=f16e307]:
                  - heading "Satisfação Média" [level=3] [ref=f16e309]
                  - generic [ref=f16e312]:
                    - generic [ref=f16e313]: 0.0/10
                    - progressbar [ref=f16e314]
                - generic [ref=f16e316]:
                  - heading "Performance Média" [level=3] [ref=f16e318]
                  - generic [ref=f16e321]:
                    - generic [ref=f16e322]: 0.0/10
                    - progressbar [ref=f16e323]
              - generic [ref=f16e325]:
                - generic [ref=f16e326]:
                  - heading "Duração Média" [level=3] [ref=f16e328]
                  - generic [ref=f16e332]:
                    - generic [ref=f16e333]: 5m 36s
                    - paragraph [ref=f16e334]: Por chamada
                - generic [ref=f16e335]:
                  - heading "Taxa de Conclusão" [level=3] [ref=f16e337]
                  - generic [ref=f16e341]:
                    - generic [ref=f16e342]: 50.0%
                    - progressbar [ref=f16e343]
                - generic [ref=f16e345]:
                  - heading "Alertas Pendentes" [level=3] [ref=f16e347]
                  - generic [ref=f16e350]: "0"
                - generic [ref=f16e352]:
                  - heading "Meta Geral" [level=3] [ref=f16e354]
                  - generic [ref=f16e359]:
                    - generic [ref=f16e360]: Em progresso
                    - paragraph [ref=f16e361]: Satisfação & Performance ≥ 8
              - generic [ref=f16e362]:
                - generic [ref=f16e363]:
                  - heading "Tempo Total em Espera" [level=3] [ref=f16e365]
                  - generic [ref=f16e369]:
                    - generic [ref=f16e370]: 0m 0s
                    - paragraph [ref=f16e371]: 0 eventos de hold
                - generic [ref=f16e372]:
                  - heading "Média por Hold" [level=3] [ref=f16e374]
                  - generic [ref=f16e378]:
                    - generic [ref=f16e379]: 0m 0s
                    - progressbar [ref=f16e380]
                - generic [ref=f16e382]:
                  - heading "Taxa de Hold" [level=3] [ref=f16e384]
                  - generic [ref=f16e388]:
                    - generic [ref=f16e389]: 0.0%
                    - paragraph [ref=f16e390]: Chamadas com espera
                - generic [ref=f16e391]:
                  - heading "Alertas de Espera" [level=3] [ref=f16e393]
                  - generic [ref=f16e396]:
                    - generic [ref=f16e397]: "0"
                    - paragraph [ref=f16e398]: Pendentes
              - generic [ref=f16e399]:
                - heading "Conversation Intelligence Últimos 7 dias" [level=3] [ref=f16e401]:
                  - text: Conversation Intelligence
                  - generic [ref=f16e410]: Últimos 7 dias
                - generic [ref=f16e412]:
                  - generic [ref=f16e413]:
                    - generic [ref=f16e414]: Talk Ratio Médio
                    - generic [ref=f16e418]: —
                    - paragraph [ref=f16e419]: Sem transcrição no período
                  - generic [ref=f16e420]:
                    - generic [ref=f16e421]: Chamadas c/ Objeção
                    - generic [ref=f16e424]: 0.0%
                    - paragraph [ref=f16e425]: 12 chamadas
                  - generic [ref=f16e426]:
                    - generic [ref=f16e427]: Momentos-chave
                    - generic [ref=f16e431]: "0"
                    - paragraph [ref=f16e432]: Detectados pela IA
                  - generic [ref=f16e433]:
                    - generic [ref=f16e434]: Top concorrentes
                    - paragraph [ref=f16e441]: Nenhum mencionado
              - generic [ref=f16e442]:
                - generic [ref=f16e444]:
                  - heading "Previsão de receita" [level=3] [ref=f16e445]
                  - tablist [ref=f16e450]:
                    - tab "7d" [ref=f16e451] [cursor=pointer]
                    - tab "30d" [selected] [ref=f16e452] [cursor=pointer]
                    - tab "90d" [ref=f16e453] [cursor=pointer]
                - paragraph [ref=f16e455]: Nenhuma oportunidade aberta no período.
              - generic [ref=f16e456]:
                - generic [ref=f16e458]:
                  - heading "Pipeline ao longo do tempo" [level=3] [ref=f16e459]
                  - tablist [ref=f16e463]:
                    - tab "7d" [ref=f16e464] [cursor=pointer]
                    - tab "30d" [selected] [ref=f16e465] [cursor=pointer]
                    - tab "90d" [ref=f16e466] [cursor=pointer]
                - generic [ref=f16e467]:
                  - paragraph [ref=f16e468]: Ainda não há retrato diário do pipeline neste período. O sistema grava um retrato por dia, automaticamente, à meia-noite.
                  - generic [ref=f16e469]:
                    - generic [ref=f16e470]: Retrato diário automático · visível só para administradores e supervisores
                    - button "Atualizar" [ref=f16e471] [cursor=pointer]
              - generic [ref=f16e472]:
                - heading "Customer Success" [level=3] [ref=f16e474]
                - generic [ref=f16e477]:
                  - generic [ref=f16e478]:
                    - generic [ref=f16e479]: Health médio
                    - generic [ref=f16e480]: "0"
                  - generic [ref=f16e481]:
                    - generic [ref=f16e482]: Em risco
                    - generic [ref=f16e485]: "0"
                    - generic [ref=f16e486]: 0 sinais ativos
                  - generic [ref=f16e487]:
                    - generic [ref=f16e488]: Pipeline renovação
                    - generic [ref=f16e492]: R$ 0
                  - generic [ref=f16e493]:
                    - generic [ref=f16e494]: Weighted
                    - generic [ref=f16e495]: R$ 0
              - generic [ref=f16e499]:
                - generic [ref=f16e500]:
                  - generic [ref=f16e505]:
                    - heading "Resumos IA de Reuniões" [level=3] [ref=f16e506]
                    - paragraph [ref=f16e507]: Notas executivas pós-chamada geradas automaticamente
                  - link "Ver todos" [ref=f16e508] [cursor=pointer]:
                    - /url: /meeting-summaries
                - generic [ref=f16e509]:
                  - generic [ref=f16e510]:
                    - generic [ref=f16e511]: Resumos recentes
                    - generic [ref=f16e512]: "0"
                  - generic [ref=f16e513]:
                    - generic [ref=f16e514]: Follow-ups
                    - generic [ref=f16e517]: "0"
                  - generic [ref=f16e518]:
                    - generic [ref=f16e519]: Itens de ação
                    - generic [ref=f16e523]: "0"
              - generic [ref=f16e524]:
                - generic [ref=f16e525]:
                  - heading "Agent Assist (7d)" [level=3] [ref=f16e530]
                  - link "ver tudo →" [ref=f16e531] [cursor=pointer]:
                    - /url: /agent-assist
                - generic [ref=f16e532]:
                  - generic [ref=f16e533]:
                    - generic [ref=f16e534]: Sinais gerados
                    - paragraph [ref=f16e539]: "0"
                  - generic [ref=f16e540]:
                    - generic [ref=f16e541]: Taxa de aceitação
                    - paragraph [ref=f16e546]: 0%
                  - generic [ref=f16e547]:
                    - generic [ref=f16e548]: Top intent
                    - paragraph [ref=f16e554]: —
                  - generic [ref=f16e555]:
                    - generic [ref=f16e556]: Compliance
                    - paragraph [ref=f16e560]: "0"
                    - generic [ref=f16e561]: sem violações
              - generic [ref=f16e562]:
                - generic [ref=f16e564]:
                  - generic [ref=f16e570]:
                    - heading "Outbound Compliance & Score" [level=3] [ref=f16e571]
                    - paragraph [ref=f16e572]: TCPA/LGPD • janela ótima • score preditivo (7d)
                  - button "Abrir" [ref=f16e573] [cursor=pointer]
                - generic [ref=f16e575]:
                  - generic [ref=f16e576]:
                    - generic [ref=f16e577]: Consentimentos (7d)
                    - generic [ref=f16e582]: "0"
                  - generic [ref=f16e583]:
                    - generic [ref=f16e584]: Opt-outs (7d)
                    - generic [ref=f16e588]: "0"
                  - generic [ref=f16e589]:
                    - generic [ref=f16e590]: Padrões calculados
                    - generic [ref=f16e595]: "0"
                  - generic [ref=f16e596]:
                    - generic [ref=f16e597]: Taxa atend. média
                    - generic [ref=f16e601]: 0.0%
              - generic [ref=f16e602] [cursor=pointer]:
                - heading "Tradução Multilíngue (7d)" [level=3] [ref=f16e604]
                - generic [ref=f16e613]:
                  - generic [ref=f16e614]:
                    - generic [ref=f16e615]:
                      - paragraph [ref=f16e616]: "0"
                      - paragraph [ref=f16e617]: traduções
                    - generic [ref=f16e618]:
                      - paragraph [ref=f16e619]: 0ms
                      - paragraph [ref=f16e620]: latência média
                  - paragraph [ref=f16e622]: Sem traduções neste período.
              - link "Omnichannel 0 Abertas — SLA 7d 0 Violações Voz 0 WhatsApp 0 E-mail 0 Chat 0 SMS 0" [ref=f16e623] [cursor=pointer]:
                - /url: /inbox
                - generic [ref=f16e624]:
                  - heading "Omnichannel" [level=3] [ref=f16e630]
                  - generic [ref=f16e631]:
                    - generic [ref=f16e632]:
                      - generic [ref=f16e633]: "0"
                      - generic [ref=f16e634]: Abertas
                    - generic [ref=f16e635]:
                      - generic [ref=f16e636]: —
                      - generic [ref=f16e637]: SLA 7d
                    - generic [ref=f16e638]:
                      - generic [ref=f16e639]: "0"
                      - generic [ref=f16e640]: Violações
                  - generic [ref=f16e641]:
                    - generic [ref=f16e642]:
                      - generic [ref=f16e643]: Voz
                      - generic [ref=f16e647]: "0"
                    - generic [ref=f16e648]:
                      - generic [ref=f16e649]: WhatsApp
                      - generic [ref=f16e653]: "0"
                    - generic [ref=f16e654]:
                      - generic [ref=f16e655]: E-mail
                      - generic [ref=f16e660]: "0"
                    - generic [ref=f16e661]:
                      - generic [ref=f16e662]: Chat
                      - generic [ref=f16e666]: "0"
                    - generic [ref=f16e667]:
                      - generic [ref=f16e668]: SMS
                      - generic [ref=f16e672]: "0"
              - generic [ref=f16e673]:
                - generic [ref=f16e674]:
                  - heading "Follow-ups pendentes (24h)" [level=3] [ref=f16e675]
                  - link "Ver todos" [ref=f16e679] [cursor=pointer]:
                    - /url: /callbacks
                - paragraph [ref=f16e681]: Nenhum follow-up agendado nas próximas 24h.
              - generic [ref=f16e682]:
                - generic [ref=f16e683]:
                  - heading "Volume de Chamadas (7 dias)" [level=3] [ref=f16e685]
                  - generic [ref=f16e691]:
                    - list [ref=f16e693]:
                      - listitem [ref=f16e694]:
                        - img "Concluídas legend icon" [ref=f16e695]
                        - text: Concluídas
                      - listitem [ref=f16e697]:
                        - img "Total legend icon" [ref=f16e698]
                        - text: Total
                    - application [ref=f16e700]:
                      - generic [ref=f16e727]:
                        - generic [ref=f16e728]:
                          - generic [ref=f16e729]: 25/12
                          - generic [ref=f16e731]: 26/12
                          - generic [ref=f16e733]: 27/12
                          - generic [ref=f16e735]: 28/12
                          - generic [ref=f16e737]: 29/12
                          - generic [ref=f16e739]: 31/12
                        - generic [ref=f16e741]:
                          - generic [ref=f16e742]: "0"
                          - generic [ref=f16e744]: "3"
                          - generic [ref=f16e746]: "6"
                          - generic [ref=f16e748]: "9"
                          - generic [ref=f16e750]: "12"
                - generic [ref=f16e752]:
                  - heading "Tendência de Satisfação e Performance (7 dias)" [level=3] [ref=f16e754]
                  - generic [ref=f16e760]:
                    - list [ref=f16e762]:
                      - listitem [ref=f16e763]:
                        - img "Performance legend icon" [ref=f16e764]
                        - text: Performance
                      - listitem [ref=f16e766]:
                        - img "Satisfação legend icon" [ref=f16e767]
                        - text: Satisfação
                    - application [ref=f16e769]:
                      - generic [ref=f16e781]:
                        - generic [ref=f16e782]:
                          - generic [ref=f16e783]: 25/12
                          - generic [ref=f16e785]: 26/12
                          - generic [ref=f16e787]: 27/12
                          - generic [ref=f16e789]: 28/12
                          - generic [ref=f16e791]: 29/12
                          - generic [ref=f16e793]: 31/12
                        - generic [ref=f16e795]:
                          - generic [ref=f16e796]: "0"
                          - generic [ref=f16e798]: "3"
                          - generic [ref=f16e800]: "6"
                          - generic [ref=f16e802]: "10"
                - generic [ref=f16e804]:
                  - heading "Distribuição de Sentimentos" [level=3] [ref=f16e806]
                  - application [ref=f16e811]
              - generic [ref=f16e812]:
                - heading "Top 5 Agentes" [level=3] [ref=f16e814]
                - generic [ref=f16e823]:
                  - list [ref=f16e825]:
                    - listitem [ref=f16e826]:
                      - img "Chamadas legend icon" [ref=f16e827]
                      - text: Chamadas
                    - listitem [ref=f16e829]:
                      - img "Performance legend icon" [ref=f16e830]
                      - text: Performance
                    - listitem [ref=f16e832]:
                      - img "Satisfação legend icon" [ref=f16e833]
                      - text: Satisfação
                  - application [ref=f16e835]:
                    - generic [ref=f16e857]:
                      - generic [ref=f16e858]:
                        - generic [ref=f16e859]: "0"
                        - generic [ref=f16e861]: "2"
                        - generic [ref=f16e863]: "4"
                        - generic [ref=f16e865]: "6"
                        - generic [ref=f16e867]: "8"
                      - generic [ref=f16e869]:
                        - generic [ref=f16e870]: Ana Fictícia
                        - generic [ref=f16e872]: BernardoFictício deVasconcelos
  - generic [aria-hidden] [ref=f16e874]: Ana Fictícia
```

# Test source

```ts
  185 |                   el: descrever(elemento),
  186 |                   fronteira,
  187 |                   recortado: recortadoPor(elemento, escopo === document.body ? null : escopo),
  188 |                   texto: (elemento.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40),
  189 |                   ancestrais,
  190 |                   largura: Math.round(caixa.width),
  191 |                 };
  192 |               });
  193 | 
  194 |           // Texto sem elemento dono: um <td> com nowrap estica a página sem que
  195 |           // nenhuma caixa passe da borda, e o relatório acima ficaria vazio.
  196 |           const textosDe = (escopo: Element, limite: number) => {
  197 |             const achados: string[] = [];
  198 |             const caminhante = document.createTreeWalker(escopo, NodeFilter.SHOW_TEXT);
  199 |             for (let no = caminhante.nextNode(); no && achados.length < 3; no = caminhante.nextNode()) {
  200 |               const conteudo = (no.textContent ?? '').trim();
  201 |               if (!conteudo) continue;
  202 |               const faixa = document.createRange();
  203 |               faixa.selectNodeContents(no);
  204 |               const caixa = faixa.getBoundingClientRect();
  205 |               if (caixa.width > 0 && caixa.right > limite + 1) {
  206 |                 const dono = no.parentElement ?? escopo;
  207 |                 achados.push(
  208 |                   `${descrever(dono)} "${conteudo.replace(/\s+/g, ' ').slice(0, 40)}" ` +
  209 |                     `[${Math.round(caixa.left)}..${Math.round(caixa.right)}]`,
  210 |                 );
  211 |               }
  212 |             }
  213 |             return achados;
  214 |           };
  215 | 
  216 |           // Quem estica o <main> é o elemento cujo conteúdo passa dele mesmo sem
  217 |           // rolagem (overflow-x visível): a rolagem proposital fica de fora.
  218 |           const semRecorte = (escopo: Element) =>
  219 |             Array.from(escopo.querySelectorAll('*'))
  220 |               .filter((elemento) => {
  221 |                 if (elemento.clientWidth <= 0) return false;
  222 |                 if (getComputedStyle(elemento).overflowX !== 'visible') return false;
  223 |                 return elemento.scrollWidth > elemento.clientWidth + 1;
  224 |               })
  225 |               .slice(0, 4)
  226 |               .map((elemento) => `${descrever(elemento)} sw=${elemento.scrollWidth}`);
  227 | 
  228 |           const principal = document.querySelector('main');
  229 |           const conteudo = principal
  230 |             ? {
  231 |                 scrollWidth: principal.scrollWidth,
  232 |                 clientWidth: principal.clientWidth,
  233 |                 transbordoPx: Math.max(0, principal.scrollWidth - principal.clientWidth),
  234 |                 culpados: culpadosDe(principal, principal.getBoundingClientRect().right),
  235 |                 textos: textosDe(principal, principal.getBoundingClientRect().right),
  236 |                 semRecorte: semRecorte(principal),
  237 |               }
  238 |             : null;
  239 | 
  240 |           return {
  241 |             scrollWidth: raiz.scrollWidth,
  242 |             clientWidth: viewport,
  243 |             culpados: culpadosDe(document.body, viewport),
  244 |             textos: textosDe(document.body, viewport),
  245 |             conteudo,
  246 |             titulo: (document.querySelector('h1')?.textContent ?? '').trim(),
  247 |           };
  248 |         });
  249 | 
  250 |         capturas.push({
  251 |           tela: tela.nome,
  252 |           rota: tela.rota,
  253 |           largura,
  254 |           url: new URL(page.url()).pathname,
  255 |           ...medida,
  256 |           transbordoPx: Math.max(0, medida.scrollWidth - medida.clientWidth),
  257 |         });
  258 |       }
  259 |     }
  260 | 
  261 |     writeFileSync(join(SAIDA, 'relatorio.json'), JSON.stringify(capturas, null, 2));
  262 |     // stdout do runner: é por aqui que o relatório das medidas chega ao log do CI.
  263 |     process.stdout.write(`RELATORIO-270 ${JSON.stringify(capturas)}\n`);
  264 | 
  265 |     expect(capturas).toHaveLength(TELAS.length * LARGURAS.length);
  266 |     // Cada captura é da rota pedida, não de um redirect: sem isto, cinco telas
  267 |     // deslogadas viram cinco imagens iguais e o relatório diz "tudo certo".
  268 |     expect(
  269 |       capturas.filter((c) => c.url !== c.rota).map((c) => `${c.tela}: pedi ${c.rota}, veio ${c.url}`),
  270 |     ).toEqual([]);
  271 |     // Etapa 271: nem a página rola de lado, nem o conteúdo fica cortado no <main>.
  272 |     expect(
  273 |       capturas
  274 |         .filter((c) => c.transbordoPx > 0 || (c.conteudo?.transbordoPx ?? 0) > 0)
  275 |         .map((c) => ({
  276 |           tela: c.tela,
  277 |           largura: c.largura,
  278 |           pagina: c.transbordoPx,
  279 |           conteudo: c.conteudo?.transbordoPx ?? 0,
  280 |           culpados: [...c.culpados, ...(c.conteudo?.culpados ?? [])].filter((k) => k.fronteira),
  281 |           textos: [...c.textos, ...(c.conteudo?.textos ?? [])],
  282 |           semRecorte: c.conteudo?.semRecorte ?? [],
  283 |         })),
  284 |       'transbordo horizontal: a página ou o conteúdo passou da largura da tela',
> 285 |     ).toEqual([]);
      |       ^ Error: transbordo horizontal: a página ou o conteúdo passou da largura da tela
  286 |   });
  287 | });
```