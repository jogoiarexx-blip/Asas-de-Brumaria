## CP48 — Caldeira da Aurora

- Duas cadeias com 11 picos, pinheiros, neve e quatro quedas de água surgiram a noroeste e sudeste do Refúgio. O radar mostra os novos relevos.
- Monte o dragão e pressione K ou toque em Rota da Aurora. Atravesse o aro violeta a noroeste, a 48 m de altura. Finalize o treino ou entregue o filhote antes de viajar.
- Na Caldeira, explore 19 picos e voe a até 11 m de cada um dos três cristais. Cada santuário concede um ponto de treino na primeira visita. K alterna entre o próximo santuário e o portal ao sul. R volta à vila.
- O jogo salva os santuários acesos. Ao reabrir a partida, você retorna ao lado do portal no arquipélago.
- A tela de viagem aparece antes da importação do mapa. As ilhas liberam os lotes de vegetação, espuma e texturas grandes. A Caldeira é montada em quatro setores e libera os recursos locais na saída. A água, o céu e as texturas de rocha e cascata são compartilhados.

## CP47 — Memória e troca de mapas

- Ao entrar nas montanhas, o jogo libera as texturas de terreno de 1K e 2K das ilhas antes de montar o novo cenário. Mantém as prévias de 512 px já disponíveis e a textura compartilhada das rochas.
- A fila evita repetir pedidos em andamento, cancela envios pendentes das ilhas e descarta imagens que terminam de carregar fora da região. A liberação da textura também fecha a imagem decodificada quando ela pertence exclusivamente ao carregador.
- No retorno ou após uma falha de travessia, o jogo retoma o carregamento pela posição de chegada. F3 mostra os descartes antes do envio à GPU.

## CP46 — Visibilidade durante o voo

- Com a câmera parada, o jogo reutiliza a seleção de nuvens, aves, pólen, grama e flores enquanto o lote permanece igual. Mudanças de posição, cor, quantidade ou projeção renovam a seleção.
- Durante o voo, o filtro testa primeiro o lado da câmera que ocultou cada objeto no quadro anterior. Ao virar, o jogo verifica o enquadramento atual antes de voltar a desenhar o objeto.
- F3 indica quantas instâncias aproveitaram o resultado anterior, incluindo as que continuam fora de quadro.

## CP45 — Natureza no campo de visão

- Nuvens, aves marinhas, pólen, grama e flores passam por uma seleção individual antes do desenho. O filtro considera o balanço da vegetação e o movimento das asas.
- A seleção preserva as cores e os limites de cada modo gráfico. Girar a câmera no modo foto atualiza a seleção sem mover os animais.
- F3 mostra quantas instâncias desses cinco grupos foram selecionadas entre as disponíveis após o filtro de distância e qualidade.

## CP44 — Correntes de ar e rasantes

- A câmera filtra as correntes de ar e os respingos das asas antes de preparar as matrizes para desenho. A sustentação do dragão continua independente da câmera.
- No modo foto, girar a câmera mostra novamente os efeitos que voltam ao enquadramento sem avançar a simulação.
- O painel F3 mostra quantas fitas de vento e quantos respingos foram enviados para desenho.

## CP43 — Sombras, lanternas e patrulhas

- Os moradores com modelos simples desenham braços e pernas em um único lote por pessoa. Cada articulação mantém o movimento da caminhada, inclusive na sombra.
- No modo Equilibrado, a sombra dos inimigos acompanha corpo, cabeça, asas e cauda. O modo Qualidade mantém também as sombras dos detalhes menores.
- As lanternas da vila, dos faróis e do porto compartilham uma malha e um material. A câmera filtra cada lanterna antes do desenho. O brilho fica desligado de dia e no segundo mapa.
- Sentinelas e guardiões distantes deixam de animar o modelo oculto. No Equilibrado, patrulhas fora de vista a mais de 190 m atualizam a cada 0,2 s. A distância continua sendo verificada a cada quadro.
- A iluminação acompanha o jogador já no primeiro quadro após uma travessia. As estatísticas de personagens só são calculadas quando o painel F3 está aberto.

## CP42 — Memória e efeitos de voo

- Trocar o dragão ou o modelo do cavaleiro libera as texturas de animação dos esqueletos anteriores. A prévia do estábulo também libera essas texturas.
- Durante o voo e na prévia, só o dragão exibido recebe animação. A física, a posição da sela e o movimento do corpo continuam ativos.
- A câmera filtra as partículas de combate e resgate antes de montar o lote de desenho. Elas continuam se movendo fora da tela. O painel F3 mostra quantas estão no enquadramento em relação ao total ativo.
- Os efeitos, a espuma e as correntes de ar atualizam apenas o trecho usado de cada lote. Ao trocar de mapa ou restaurar a posição, os efeitos antigos e os rastros são limpos.

## CP41 — Vila e oceano

- A câmera seleciona os setores do oceano que podem aparecer na tela. Eles continuam em uma única chamada de desenho, com a malha, as ondas e as texturas originais. A câmera parada reutiliza os mesmos índices.
- No Refúgio, as paredes das casas e o relevo ocultam elementos da vila e barcos totalmente encobertos. O jogo preserva as colisões, as interações e os objetos necessários para projetar sombras.
- Caixas e postes da vila são desenhados em lotes. Os nove monumentos compartilham geometrias e atualizam as animações distantes com menor frequência. As descobertas continuam imediatas.
- O porto suspende as rotas durante a visita às montanhas. Quando você volta, os veleiros retomam as posições correspondentes ao relógio do jogo.
- Pressione F3 para consultar o número de setores do mar enviados para desenho e os grupos ocultos na vila. Use B para comparar os modos gráficos.

## CP40 — Desempenho de voo

- O personagem e o dragão usam menos triângulos quando aparecem pequenos na tela. De perto, a malha original continua ativa. As versões compartilham o esqueleto, as animações e os materiais.
- Nas montanhas, o relevo pode encobrir navios, ninhos e setores inteiros do pinhal. O jogo mantém as colisões e o combate ativos. Os setores visíveis compartilham uma chamada de desenho.
- A vegetação em cache deixa de reaparecer em ilhas ocultas. Sombras de árvores ficam na faixa próxima. Os sinais das missões do arquipélago saem da cena durante a viagem às montanhas.
- O terreno prioriza texturas de costas próximas. As metas para mapas ativos são 20, 32 e 72 MiB nos modos leve, equilibrado e detalhado. A previsão inclui prévias e mipmaps. Durante uma troca, a textura anterior pode continuar em memória até a substituta ficar pronta.
- F3 mostra a redução de triângulos dos modelos, a previsão de memória do terreno e, nas montanhas, as árvores enviadas para desenho e os grupos ocultos pelo relevo.

## Rotas de voo nas montanhas

- Depois de liberar o fogo, monte no dragão e pressione L ou toque no radar para localizar o portal. Repita para voltar ao objetivo atual.
- Nas Montanhas da Sombra, use o mesmo comando para alternar entre o combate, os bandos, as áreas de busca dos ninhos, as grutas e a volta. Os ovos só aparecem no radar de perto. Durante o Desafio das Três Grutas, a orientação segue a prova até o fim ou até você cancelar com J.
- Cruze o aro azul a oeste, a 55 m de altura, para voltar às ilhas. O marcador e a passagem agora coincidem. Voar perto da fronteira já não interrompe a exploração.
- O novo marcador usa a interface 2D e o módulo de rotas das montanhas carrega na travessia. A simulação dos moradores, dragões selvagens e inimigos das ilhas fica pausada enquanto você visita o segundo mapa.

## Desafio das Três Grutas

- Depois de vencer o dragão colossal, decole e pressione J ou toque em Três Grutas no painel de objetivos. Use o mesmo comando para cancelar. A prova também fica disponível em visitas futuras.
- O radar indica onde alinhar a aproximação. Cruze a Gruta das Marés e a Abóbada de Ametista para leste. Depois atravesse a Galeria do Sol para oeste. Passe pelo aro colorido na entrada e pelo dourado na saída de cada túnel.
- O tempo começa no primeiro aro. Ouro até 55 s, prata até 90 s e bronze até 150 s. A primeira vitória concede 4 pontos de treino. O melhor tempo fica salvo. Pousar ou sair do mapa encerra a tentativa.
- A prova reutiliza o aro das montanhas e só é carregada junto com o segundo mapa.

## Travessia entre mapas

- Aproxime-se da ilha do portal sem carregar o segundo mapa. Entre no aro montado depois de liberar o fogo para viajar até as Montanhas da Sombra.
- A tela de viagem mostra o destino e as etapas de preparação. O voo, o combate e os cronômetros ficam pausados até o cenário estar pronto.
- Ao voltar, o jogo libera os objetos, materiais e colisões das montanhas. As descobertas e a missão ficam salvas. Se a entrada falhar, tente de novo pelo portal.

## Escolta dos filhotes e galerias da montanha

- Trevo, Íris e Favo reagem à aproximação. O aro fica laranja se o dragão vier rápido demais e dourado durante o resgate. Acompanhe a confiança no painel e escolte cada filhote até o ninho.
- Batedor, Mergulhador e Caçador usam velocidades, alturas e flancos diferentes. O aviso indica de onde vem o disparo. Mude de direção ou acerte o atacante para interromper a preparação.
- Nas Montanhas da Sombra, siga a linha violeta ao norte até a Abóbada de Ametista. Atravesse as três galerias sem pousar, em qualquer sentido. Cada uma das duas primeiras rende um ponto e a última rende três. O progresso fica salvo.
- As grutas compartilham a mesma malha e textura de rocha. Peças rígidas dos filhotes e inimigos são agrupadas por material. Em telas baixas, o botão do estábulo deixa o radar livre.

## Copa das Marés

- Após o primeiro treino, pouse na vila e abra o estábulo com T. Rasante das Conchas tem oito aros sobre o mar. Subida do Véu Azul passa por duas correntes de ar em nove aros.
- Conclua as duas provas para liberar a Volta das Nove Ilhas. São doze aros e seis pontos de treino na chegada. O melhor tempo e a medalha de cada prova ficam no salvamento.
- A indicação de altura mostra quanto subir ou descer até o próximo aro. Os sete circuitos usam uma única malha de duas faixas coloridas, sem textura ou sombra adicional.

## Sombras e distância de desenho

- O cavaleiro, os dragões e os moradores com modelos animados usam uma silhueta simplificada para projetar sombras. O desenho dos personagens mantém os vértices, texturas e animações originais.
- No modo equilibrado, o mapa de sombras pode ser reaproveitado entre quadros. Na pausa ele fica congelado. Ao mudar de região ou de qualidade, a iluminação volta a ser calculada.
- As nove ilhas compartilham um único conjunto de índices com três níveis de detalhe. A troca acontece pela distância da câmera e mantém intactos o solo, as colisões e os objetivos.
- O mar e o céu são desenhados depois do terreno opaco. Os picos distantes são calculados só na linha do horizonte, e o jogo deixa de enviar nuvens totalmente transparentes para a GPU.

## Rochas, nuvens e oceano de Brumária

- As Montanhas da Sombra ganharam cumes nevados, vegetação nas encostas e rochas com saliências. As falésias, cavernas e montanhas compartilham o mesmo mapa de rocha de 512 px do arquipélago.
- A água fica mais clara perto da costa e as ondulações se cruzam com o vento. As nuvens mudam com a luz do dia e usam menos amostras no modo econômico.
- As samambaias balançam com a brisa. Casas, pedras da fogueira, bandos e navios usam menos chamadas de desenho. Velas, mastros e conveses continuam reagindo aos danos de forma independente.

## Mergulhos, correntes ascendentes e rasantes

- Ganhe altura e segure **W + Z** em voo para mergulhar. No controle, avance e segure LB/L1. No celular, avance com **Descer** pressionado. A velocidade extra depende da altura perdida, chega a 18 m/s e diminui ao nivelar. Frear ou colidir cancela o bônus. Espaço tem prioridade para subir.
- Procure as cinco espirais azuis no mar. A primeira fica a nordeste do Refúgio. Atravesse o centro em voo sem descer nem frear para ganhar altitude. As outras ficam nos caminhos do Véu Azul, dos Cristais, das Conchas e nas Montanhas da Sombra.
- Chegue perto da superfície a mais de 58 km/h para ver espuma e gotículas sob as asas. O dragão nivela sobre a água sem pousar. Para pousar em terra, reduza a velocidade e desça com Z ou Ctrl.
- As asas e a câmera acompanham o mergulho. As correntes e o spray usam duas malhas instanciadas com menos partículas no modo leve.

## Pinhais das Montanhas da Sombra

- Após liberar o fogo, atravesse o portal azul a leste da Ilha das Cinzas. As duas missões são opcionais e continuam disponíveis depois da vitória sobre o chefe.
- **Vigília das Asas** — siga as setas turquesa e âmbar do minimapa. Voe por 2 segundos na direção de cada líder, a até 34 m dele e a pelo menos 22 km/h. Se perder o contato, tente novamente.
- **Berçários da Bruma** — procure clareiras a oeste, norte e sudeste. Os anéis dourados aparecem a 64 m de distância horizontal. Passe sobre os ovos a até 15 m do chão, no centro de cada clareira.
- Cada missão completa dá dois pontos de treino uma única vez. O jogo guarda os bandos acompanhados e os ninhos encontrados ao sair da região e ao recarregar a partida.

## Vida no porto e grutas das marés

- A pé, aproxime-se das pontas dos dois atracadouros. Use E para pilotar a Gaivota, mais ágil, ou a Faísca, mais rápida. W acelera, S freia e engata a ré, A/D viram e E retorna ao cais. As lanchas usam os mesmos eixos do controle e da tela de toque. Os veleiros continuam nas rotas comerciais.
- Dois pescadores trabalham no porto. As quatro casas do Refúgio têm interiores com móveis, colisões e pistas sobre as ilhas. Pressione E à porta para entrar e E novamente para sair.
- Passe de lancha ou em voo baixo pelas cachoeiras do Véu Azul e das Conchas. A Gruta do Prisma e a Gruta do Âmbar valem um ponto de treinamento cada, uma única vez. As duas têm fundo fechado.
- Ao salvar em uma casa ou lancha, a partida retoma na porta ou no cais, com as descobertas preservadas.

## Porto do Refúgio e ilhas das águas

- O caminho de pedra a sudeste da vila leva ao antigo píer, agora ligado a um cais caminhável com dois armazéns, guindaste, carga, lanternas e dois atracadouros. Três veleiros navegam com esteiras, velas coloridas e colisões móveis. As embarcações são parte do cenário.
- Ao norte do Refúgio, procure as duas quedas da Ilha do Véu Azul. Passe a 10–22 m acima do solo junto à Lira das Águas e aperte E em voo. Ao sul, siga a rota do barco azul até a Ilha das Conchas. Pouse junto à Rosa dos Ventos e aperte E montado.
- As três quedas verticais reutilizam a textura animada das cascatas. A vegetação distante usa o carregamento gradual do arquipélago. O jogo mantém os sete marcos e desafios anteriores e salva os dois novos sem alterar a campanha.
- A validação inclui teste de caminhada no porto, deslocamento e colisão da frota, quedas, descobertas e salvamento no Chromium.

## Montanhas da Sombra — Galerias de voo e Feira do Refúgio

- Dois corredores sobre o mar atravessam novas cristas rochosas. Na região das Montanhas, siga a linha turquesa no norte (Gruta das Marés, 176 m) ou a dourada no sul (Galeria do Sol, 152 m). Ambas as entradas aceitam voo nos dois sentidos.
- As passagens usam volumes separados para teto, paredes e cumes. O relevo central ganhou uma crista a noroeste, encostas mais altas e neve irregular. A região continua carregada pelo portal das Cinzas e é liberada no retorno.
- O oceano se estende além da frota, com duas ondulações cruzadas, reflexos e espuma irregular nas praias. A mesma textura é reutilizada.
- O Refúgio ganhou uma feira de três bancas, caminho de pedras e telhados distintos. A feira usa uma única malha estática e colisões para balcões e coberturas.
- Testes de travessia, câmera e aproximação dos barcos, além de voo nos dois sentidos no Chromium.

## Voo costeiro — Rota dos Penhascos

- Novo circuito de oito balizas verdes ao redor do Refúgio, com subidas, descidas e curvas sobre o mar.
- Desbloqueado após um circuito; 105 segundos, velocidade mínima de 10 m/s e recompensa de dois pontos de treino.
- A câmera antecipa a trajetória em alta velocidade e acompanha subidas e descidas; a órbita manual mantém prioridade.
- Curvas aéreas ligeiramente mais responsivas, com o limite de inclinação anterior.
- Reutiliza geometrias, marcadores, colisões e progressão existentes; não adiciona arquivos de textura ou modelos.
- Inclui regressões para a rota, câmera e controle.

## v1.7.3 — Navios inimigos das Montanhas da Sombra (14/11/2026)

- Remodelados os **três navios inimigos** do mapa Montanhas da Sombra — não os barcos decorativos do píer.
- Cascos longos com proa e popa afiladas, bordas, quilha, convés de tábuas, bancos, escudos laterais e ferragens.
- Velas curvas em malha leve, mastros com cordas, bandeiras e três paletas inimigas.
- Balanço suave em dois eixos e espuma visual discreta na linha d’água.
- Preservadas posições, colisões, dois acertos para afundar, navios destruídos nos saves, destroços, ondas e fase do chefão.
- Geometrias e materiais reutilizados entre os três navios; região continua carregada sob demanda.
- Adicionados testes de regressão do cenário dos navios inimigos.

## v1.7.2 — Dragões, casas e ilhas renovados (14/11/2026)

- **Cascata corrigida**: a água subia a encosta; agora desce até o mar.
- **Dragões procedurais** (selvagens e inimigos): asas de membrana em leque com borda recortada e ossos dos dedos no lugar dos triângulos chapados; pescoço, ventre claro, coxas, garras, mandíbula, presas, placas e cristas. Juntas e animações não mudaram.
- **Casas**: alicerce de pedra, esteios, beiral, janelas que acendem à noite, chaminé, alpendre e degrau. Colisão idêntica; peças fundidas por material.
- **Ilhas**: pedras na arrebentação e dois pilares de rocha por ilha (uma malha instanciada; os pilares têm colisão de voo). **Píer com dois barcos** no Refúgio, com lanterna que acende à noite.
- **Aves** com corpo, cabeça, bico, asas em três painéis de pontas escuras e cauda em leque.
- Testes Node: 604 → 610.

## v1.7.1 — Trilha sonora e estábulo organizado (14/11/2026)

- **Trilha generativa** (`src/systems/Music.js`): acordes e melodia pentatônica criados em tempo real, sem arquivos de áudio. Quatro climas: vila, voo, noite e combate (entra por 7 s após dano, tiro inimigo ou acerto). Controle "Música" nas configurações (padrão 60%); pausa e mudo (M) silenciam.
- **Estábulo reorganizado**: pontos, missões, Elo, dragões, habilidades e circuitos vêm primeiro; as ferramentas de importar modelos foram para o fim, em "AVANÇADO · MODELOS 3D".
- **Quadro de missões** mostrava IARA, BORIN e TAVI, nomes que não aparecem mais na vila. Agora usa o nome da plaquinha de cada morador.
- **Modo foto** esconde as plaquinhas de nome dos moradores.
- Testes Node: 598 → 604.

## v1.7.0 — Nível de Elo e modo foto (14/11/2026)

- **Nível de Elo (1 a 5)**: a parceria com o dragão cresce ao voar montado (1 de Elo a cada 10 s), fazer carinho em dragões selvagens e ganhar pontos de treino (5 de Elo por ponto). Barra no HUD e painel no estábulo.
- Bônus por nível: 2 = +12% de recuperação de energia; 3 = **Assobio do domador**; 4 = −12% de gasto de energia e +4% de velocidade; 5 = +20% de dano do sopro e +15 de energia máxima.
- **Assobio**: a pé e longe do dragão, E (ou MONTAR no celular) faz o dragão pousar num ponto livre ao lado do herói. Recarga de 20 s; não funciona nas Montanhas.
- Saves antigos ganham Elo proporcional aos pontos já conquistados. No nível 1 todos os atributos são idênticos aos da v1.6.1.
- **Modo foto** dentro da pausa: esconde HUD e painel, o mundo fica congelado e a câmera orbita com arrastar, roda ou analógico direito. Esc sai do modo foto; Esc de novo retoma.
- Testes Node: 593 → 598.

## v1.6.1 — Pausa, cascatas e noites vivas (14/11/2026)

- **Pausa (Esc)**: com painéis abertos, Esc fecha; com tudo fechado, pausa. Simulação, clima, relógio e áudio param; o progresso é salvo. Botão "PAUSAR" no menu do HUD para celular.
- **Cascatas** na Ilha das Cascatas: três riachos que descem a encosta até o mar, em uma única malha sem colisão.
- **Lanternas da vila acendem ao anoitecer** (emissivo + brilho aditivo). Nenhuma luz dinâmica nova, nenhum shader recompilado.
- **Aurora** ao norte nas noites, calculada no shader do céu.
- Herói: texturas 2048² → 1024² (4× menos memória de vídeo e envio mais rápido; malha e 16 animações intactas).
- `tests/browser-performance.mjs` atualizado para as 28 aves do nível EQUILIBRADO.
- Testes Node: 589 → 593.

## v1.6.0 — Brumária: Elo dos Dragões · voo sem engasgos (14/11/2026)

- **Novo nome**: Asas de Brumária passa a se chamar **Brumária: Elo dos Dragões** (menu, HUD, título e scripts). Saves antigos continuam válidos.
- **Travadas ao atirar/carregar textura corrigidas**: o ajuste automático de qualidade não muda mais `shadowMap.enabled`, `castShadow` nem `light.visible` em pleno voo (isso recompilava todos os shaders). Medido no mesmo roteiro: 39 shaders recompilados → 0.
- Texturas 2K do terreno decodificadas por `ImageBitmap` fora da thread principal, com intervalo mínimo entre envios: maior quadro travado 268 ms → 36 ms (SwiftShader).
- Novo `GpuPrewarm`: NPCs em GLB e Montanhas da Sombra sobem uma textura por quadro e compilam shaders antes de aparecer.
- NPCs (Astrid, Forja, Cabeça de Vento): texturas 2048² PNG → 1024² JPEG. Download 39,1 MB → 10,2 MB, malha e animações intactas.
- **Novo céu** (`SkyDome`): degradê, bruma no horizonte, halo do sol/lua e picos distantes. Um draw call, sem texturas.
- **Mar** com reflexo do céu por ângulo de visão e sem a mancha branca estourada do sol.
- Estábulo fechado não é mais reconstruído a cada abate; clima sem alocações por quadro.
- HUD: linha de velocidade/altitude/esquiva não se embaralha em voo. Textos que citavam "Nimbo" com outro dragão ativo corrigidos. Favicon embutido (fim do 404 em toda abertura).
- Three.js r180 publicado em `vendor/`: o GitHub Pages não depende mais das CDNs para abrir.
- Plano de evolução com capítulos 2 a 5 e auditoria completa em `docs/EVOLUCAO.md`.
- Testes Node: 582 → 589. Smoke, missões, vila, IA de NPCs e texturas reais em Chromium passando.

## v1.5.8 — IA de NPCs com patrulha na ilha (02/11/2026)

- Seis personagens receberam rotinas independentes: caminhar, escolher destinos, retornar periodicamente ao ponto de trabalho, descansar e responder ao jogador.
- IA determinística por NPC com velocidades e raios de patrulha diferentes, sem teleporte nem perseguição automática.
- Desvio de árvores/cabanas/rochas por colisão espacial existente; verificação de terreno, encostas e borda do oceano. Ao travar, a IA escolhe uma nova direção.
- Hitboxes da vila passam a acompanhar a posição real; grade espacial só é invalidada quando a área de colisão muda de célula, evitando reconstrução cara a cada frame.
- Astrid, Forja e Cabeça de Vento usam clipes GLB Walking, removendo movimento X/Z embutido na animação (root motion) para não deslizar; crossfade para Idle.
- Lume, Nara e Suri movimentam pernas e braços procedurais no caminhar; nome, halo e contratos seguem o NPC móvel.
- NPCs próximos param e viram para o jogador durante interações, mantendo o botão E e as missões. AI distante é suspensa pelo LOD.
- Testes Node de IA, pathfinding básico, interação, colisões e orçamento; smoke Chromium simula 54s de movimento, valida seis colisores, GLBs e contratos.

## v1.5.7 — NPCs 1 para 1 com novos GLBs (02/11/2026)

- Substituição exclusiva de três NPCs: Iara/exploradora → Astrid.glb; Borin/ferreiro → forja.glb; Tavi/vigia → cabeça de vento (2).glb. Sem repetição de GLB.
- Modelos conservam escala uniforme, alvo de altura natural de aproximadamente 3,4 unidades e pés no chão através de bounds reais; sprites de nome/ocupação ficam sobre o visual.
- Modelo original procedural fica invisível somente após importação validada. Se GLB estiver indisponível ou corrompido, NPC procedural permanece funcional.
- Carregamento sequencial e sob demanda na vila após a tela de iniciar jogo, sem baixar 40 MB de NPCs no menu.
- Animação Idle sintetizada da pose intermediária de Walking para os três modelos, que trazem apenas Running e Walking; pés/root ficam fixos, com respiração leve; estados, hitboxes, missões, diálogos e salvos mantêm os IDs anteriores.
- Testes Node verificam glTF 2.0, arquivos existentes e não duplicados; teste real Chromium verifica os três GLBs, escala e contratos.

## v1.5.6 — Grama, aves e ambientação leves (02/11/2026)

- Grama mais densa nas sete ilhas, ainda em um InstancedMesh por ilha; 440 tufos em ilha principal e 250 nas menores.
- Vento natural no shader de vértices GPU com rajadas em duas frequências, raízes fixas e deslocamento suave ao redor do personagem; vento responde ao clima.
- Três densidades de grama: Leve 48%, Equilibrado 76%, Detalhado 100%; não recalcula nem retransmite vértices a cada frame.
- Pássaros passam de cones genéricos para silhuetas em camadas (corpo, cauda, asas); batimentos e planeio animados no shader.
- Bandos distribuidos entre as sete costas com curvas mais naturais, altitude variável, inclinação nas curvas, diversidade de cores e tamanhos.
- Máximo de 14/28/42 aves conforme perfil gráfico, com descarte de instâncias fora de 390 unidades da câmera e taxa de atualização reduzida.
- Partículas sutis de pólen instanciadas perto das flores com 0/16/34 instâncias por qualidade; sem textura, colisão ou sombra.
- Terreno, colisões, saves e impostores WebP mantidos como antes; regressões de fórmulas, GPU e três níveis de qualidade.
- Testes Node e Chromium incluem validação do novo visual; FPS em hardware móvel real ainda depende de playtest.

## v1.5.5 — Arquipélago espaçado e WebP HLOD (02/11/2026)

- Ajustes específicos nas seis ilhas mais próximas; distância costeira mínima de 138,4 para aproximadamente 232,4 unidades, mantendo a Ilha das Cinzas e seu portal exatamente no mesmo local.
- Coordenadas originais preservadas na base, com offsets por ilha em todas as missões, marcos, criaturas, guardiões, circuitos e objetos.
- Migração de saves das v1.5.4 e anteriores uma vez; saves em oceano aberto, no portal ou na montanha não são deslocados.
- 4 imagens **WebP reais**, transparentes, 96×160, na pasta `assets/impostors/`: coníferas, árvores folhosas, rochas e cabanas.
- `ImpostorWebP` usa Box3 da geometria procedural ou GLB registrado; cada instância recebe largura/altura e centro Y reais do modelo, independentemente da resolução WebP.
- Três níveis de render: far=WebP instanciado (sem animação/colisão extra), mid=procedural simplificado sem samambaias/copa superior, near=procedural completo, incluindo árvores e rochas.
- Terreno e colisões reais não sofrem downgrade; missões, inimigos e player não viram cartazes.
- Histerese de 19 unidades, fallback para o mesh até o WebP carregar, culling por ilha, WebP instanciado com 3 tipos e quatro arquivos minúsculos.
- Cabana registrada pelo Box3 original; API genérica `registerObject` já permite GLB **estático**, sem alterar atores ativos.
- Travessia das Sete Ilhas ajustada para 315 segundos; teste de layout e streaming real no Chromium incluído.
- QA: perf em GPU física e uma campanha humana integral continuam pendentes de certificação.

## v1.5.4 — Portal na extremidade do primeiro mapa (02/11/2026)

- Portal físico deslocado para a costa leste da Ilha das Cinzas, próximo ao fim do arquipélago (x=633, z=-192,5).
- Entrada por aproximação ao anel azul na altura correta, evitando teletransporte acidental em corredores distantes.
- Montanhas carregadas sob demanda durante aproximação; entrada aguarda carregamento terminar.
- Saída e restauração de saves da montanha agora levam à costa das Cinzas.
- Bloqueio de reentrada imediata até o jogador se afastar da área e retornar.
- Minimapa, dica de missão e bússola final passam a apontar para o portal real.
- Saves antigos próximos do portal antigo migram sem perda de campanha; testes novos de proximidade, checkpoints e retorno.

## v1.5.3 — Ilhas maiores e travessias mais longas (01/11/2026)

- Centros das sete ilhas de 1,50× para 1,75× as posições originais (+16,7% contra v1.5.2).
- Raio de terra aumentado em 18% em todas as ilhas (+39,2% de área útil aproximada por ilha).
- Distância marítima mínima do arquipélago passou de cerca de 119,8 m para 138,4 m; demais pares também ganharam mar aberto.
- Terreno, praias e vegetação expandidos sem multiplicar a quantidade de lotes de terreno e materiais por ilha.
- Guarnições de fronteira, animais, NPCs, missões, checkpoints e objetivos associados aos centros atualizados.
- Pré-carregamento de ilha à frente ampliado e circuito das sete ilhas ajustado para 270 segundos.
- Minimap mantém objetivos distantes visíveis, com escala automática; oceano ampliado para 2400 × 2400 unidades.
- Saves existentes nos mapas v1 e v2 são migrados uma única vez ao layout v3, preservando progresso; montanhas e portal mantêm posições.
- Limite da Ilha das Cinzas termina antes do mapa das montanhas (x=650), com testes Node e Chromium para layout, terra, mar e saves.

## v1.5.2 — Testes de campanha e pipeline Blender 5 (01/11/2026)

- Teste real da Fúria da Noite aguarda primeiro frame animado após Play antes de medir contato das patas com o chão.
- Testes do resgate e checkpoint aguardam a conclusão da preparação gráfica; preservada a proteção de `saveGame` contra gravação durante o boot.
- Validação de portal e chefe de montanha aguarda `Game.started`, sem teletransportes durante o loading.
- Exportação de dragão CC0 adaptada às `action.slots/layers/strips/channelbags` do Blender 5, mantendo suporte antigo para 4.3.
- Workflow CC0 fixado em Ubuntu 24.04 para compatibilidade com Playwright 1.56.1.
- Testes de comportamento não substituem partida humana inteira nem certificação de GPU física.

## v1.5.1 — Auditoria e melhorias nas dez frentes (01/11/2026)

- **Voo:** aproximação vertical mais suave do terreno, sem remover o sweep de colisão; pitch acompanha velocidade vertical amortecida.
- **Câmera:** compensação gradual quando a câmera fica encurralada atrás de obstáculos, preservando o controle manual e o enquadramento das asas.
- **Combate:** inimigos atingidos interrompem a salva imediata, reagem visualmente ao impacto; indicador de acerto nos inimigos, chefes, guardiões e navios.
- **Ilhas:** sete marcos com silhuetas/acabamentos distintos e sete desafios opcionais de exploração/voo (1 ponto cada, sem ganho duplicado).
- **Missões:** dica contextual visível no HUD sem exigir abrir detalhes; as etapas e a campanha original não foram renumeradas.
- **Gráficos:** antecipação de pré-carregamento durante voos, aparecimento progressivo da espuma costeira; streaming menos frequente na qualidade LEVE.
- **Áudio:** três volumes independentes (efeitos, ambiente, interface), salvos no navegador; retomada do contexto de áudio após interrupção.
- **Mobile:** botões de toque maiores, ajustes de safe areas, HUD mais compacto e controles de qualidade preservados.
- **Salvamento:** exportação e importação JSON; validação, limite de arquivo e backup local automático do save anterior.
- **QA:** regressões Node para save/atividades/áudio; teste Chromium das Fúrias aguarda terminar preparação gráfica antes de abrir o estábulo.
- **Certificação:** execução automatizada no Chromium/SwiftShader não certifica uma campanha integral humana nem FPS em hardware real.

## v1.4.25 — Colisões espaciais e pré-carregamento inteligente de ilhas

- Implementado índice uniforme 2D por células de 32 unidades para obstáculos estáticos. Caminhada, voo, câmera, pousos, desembarque e recuperação de saves usam a mesma detecção precisa de antes, mas consultam apenas os candidatos nas células intersectadas.
- O índice é atualizado automaticamente quando obstáculos da montanha são adicionados e quando a região é removida, inclusive após substituir o array. Mantidas as colisões 3D de casas, árvores, copas e marcos.
- Pré-carregamento direcional: voando acima de 15 unidades/s, o jogo escolhe no máximo uma ilha à frente (cone de direção, até ~6 s de antecipação). Nunca ativa IA, simulação ou carregamento no menu principal.
- Antes da chegada, prepara apenas espuma costeira e floresta da ilha prevista, mais uma textura de **512 px**; as versões 1K/2K e outros detalhes continuam seguindo a distância real e a qualidade selecionada.
- Fila de GPU e texturas permanece serializada, descarte libera a previsão anterior ao mudar de rota; demais LODs por ilha seguem íntegros.
- F3 mostra o total de obstáculos, consultas e percentual de candidatos eliminados pelo filtro espacial. Nenhuma mudança na estrutura dos saves, nas missões ou nas espécies.
- Novos testes diferenciais contra a colisão antiga, incluindo 500 consultas aleatórias, 70 trajetórias de voo e caminhada, interações com a montanha e prefetch. Regressões no Chromium adicionadas à CI.

## v1.4.24 — Natureza, água, dragões, sons e poderes elementais

- **Terreno:** variação procedural de matizes por coordenada e bioma, preservando a geometria, colisões e texturas LOD (512/1024/2048 px).
- **Grama:** substituição dos cones por tufos de três lâminas curvas com raízes sombreadas, reutilizando um único BufferGeometry e InstancedMesh por ilha, mantendo as cores das estações/biomas e o carregamento progressivo existente.
- **Árvores:** copa baixa poligonagem com assimetrias sutis e coloração de troncos por instância; o LOD e o agrupamento de árvores continuam compartilhados.
- **Água:** normal e padrão de pequenas ondas melhorados em uma textura Canvas local de 384 px. Reflexo aproximado pela iluminação do sol e espuma costeira com pulsação sutil; sem reflexos em render targets adicionais.
- **Dragões:** brilho de olhos responsivo a ataques e danos na montaria procedural; nos dragões inimigos, padrões nas asas e alerta luminoso antes da rajada. Importação GLB e animações existentes não foram alteradas.
- **Sons:** sintetizador WebAudio com compressor, limite de vozes, sopro com ruído filtrado, impactos mais encorpados, som de asas e pouso. Ondas do mar e vento acompanham a posição/velocidade do dragão, com crossfade suave. Sons são gerados localmente e iniciam apenas após o clique de iniciar.
- **Novo poder:** tecla H/tela de toque ou X+Y no gamepad executa **onda elemental** com efeitos e som distintos para cada espécie, energia e recarga de 6,8 s. O pulso atinge apenas inimigos ativos dentro da distância 3D; não burla missões ou proteções do combate. F mantém o sopro e Q mantém a esquiva.
- **Performance:** as ondas e partículas reutilizam instâncias do sistema de efeitos, o anel é preparado na compilação inicial de shaders, e o cache de ilhas/LOD não foi removido.
- **QA:** 11 novos testes de regressão para regras de poderes, 3D, grama, água, luz de inimigos, controle de entrada, limites de áudio e ambientes. Suíte Node.js local: 546 aprovados.

## v1.4.23 — LOD de cenário por ilha e streaming de lotes visuais

- A criação de vegetação (árvores, pedras, grama, flores) e linhas de espuma passa a ser por ilha e **somente quando o jogador se aproxima**; o terreno, os pontos de missão e todas as colisões continuam presentes desde a inicialização.
- Fila ordenada por distância à costa: no máximo **um lote visual novo por frame**, quatro fases por ilha (costa, floresta, grama, flores). A qualidade Econômica não constrói flores invisíveis; ao voltar para Equilibrado/Detalhado, recupera a decoração completa.
- Histerese reaproveita os lotes já construídos, reduzindo trocas bruscas. Cache de até quatro ilhas fora dos grupos simultaneamente necessários; ao ultrapassar o limite, libera as regiões mais antigas fora da área e mantém intactas as ilhas que estão visíveis.
- Geometrias/material de instâncias estáticas são compartilhados entre ilhas; cada ilha preserva seu próprio buffer de instâncias e suas cores.
- O carregamento inicial do Play prepara progressivamente a decoração da região onde está o jogador **antes** do aquecimento dos shaders, sem executar a simulação no menu principal.
- Diagnóstico F3 informa ilhas residentes, lotes pendentes, instâncias criadas e regiões descartadas.
- Integra o LOD de cenários com a versão anterior de texturas 512/1024/2048 e as versões já existentes de LOD dos atores; sem alteração da física, saves, missões ou qualidade de perto.
- QA: 535 testes Node.js aprovados localmente (8 regressões novas) e teste de integração WebGL no workflow validate.yml.

## v1.4.22 — Arquipélago ampliado (distância +50%)

- Distância entre centros das sete ilhas aumentada em 50%, sem modificar raios, relevos, texturas nem a posição da vila do Refúgio.
- Posicionamento de missões, filhotes, cristais, alvos, inimigos e dragões selvagens acompanha a ilha de origem; as rotas de voo continuam acessíveis.
- As regiões opcionais de Cinzas e Cristais reposicionam guardiões, fragmentos e balizas sem alterar seus identificadores de progresso.
- Contratos e prova de travessia também seguem as novas coordenadas. A travessia das sete ilhas passa a permitir 210 segundos em vez de 165.
- Minimap adapta a escala quando o objetivo está distante; plano da água expandido para 2200 unidades.
- Limites de movimento das sentinelas e área válida do save aumentados para a nova área; migração única de coordenadas antigas mantém progresso e pontos de retorno da montanha.
- Texturas por distância e preparação de GPU das revisões anteriores preservadas.
- Regressões: 527 testes Node.js aprovados localmente, incluindo três testes novos de disposição geográfica, pontos de missão e migração de save.

## v1.4.21 — LOD de texturas por distância, com memória controlada

- Cada ilha determina sua própria qualidade de textura pela distância da costa, independentemente de outras ilhas do mesmo bioma.
- 512 px para ilhas distantes, 1024 px em média distância e, no perfil Detalhado, 2048 px mais normal map quando próximo. Em Equilibrado/Econômico, 1024 px continua sendo a resolução máxima esperada.
- Cinco previews WebP de 512 px criados localmente a partir dos originais CC0 sem baixar outra textura ou alterar os mapas 1K/2K. Transferência total dos cinco: 276.630 bytes (~270 KiB).
- Histerese nos limiares para evitar ficar trocando repetidamente quando o jogador circunda a praia. O detalhamento é progressivo sem congelar a simulação.
- Um download/decodificação/upload de GPU por vez, ordenado pela distância ao jogador; mapa atual continua exibido até a nova imagem estar pronta.
- Ilhas do mesmo bioma compartilham os mapas residentes para economizar memória, mas podem exibir resoluções diferentes ao mesmo tempo.
- Imagens antigas deixam de ocupar a GPU assim que não são mais utilizadas; as ilhas que saem de alcance voltam a um preview leve e o restante é liberado após 18 s sem retorno.
- O material normal neutro entra no aquecimento antecipado de shaders para evitar compilar o PBR de qualidade no primeiro encontro. Sem redução da qualidade de perto.
- 5 novos testes de regressão e teste de fila real com carregador simulado: 524 testes locais aprovados.

## v1.4.20 — Preparação gráfica progressiva ao iniciar a partida

- Após INICIAR/CONTINUAR, a simulação permanece parada enquanto o jogo prepara os recursos 3D necessários; o menu 2D exibe barra de progresso e descrição da etapa atual.
- Aguarda o modelo principal de dragão por tempo limitado; instancia antecipadamente guardiões inativos sem iniciar sua IA, preservando o progresso salvo.
- Percorre personagens, inimigos invisíveis, criaturas, vegetação, terreno e efeitos. Evita recompilar variantes idênticas e considera instancing, skinning, cores de vértice e sombras.
- Faz upload antecipado das texturas já prontas usando renderer.initTexture, e compila lotes de shaders com renderer.compileAsync usando materiais/geométricas reais em uma cena temporária; libera a cena provisória sem liberar os recursos do jogo.
- Executa uma renderização 3D estática de preparação para iniciar recursos de sombras, sem rodar world.update, NPCs, animações ou física no menu.
- O streaming de mapas de terreno segue em segundo plano pelo agendador existente; a qualidade gráfica escolhida é mantida e falhas de preparação não bloqueiam a partida.
- Acrescenta 4 testes de regressão (total local: 519 testes aprovados).

## v1.4.19 — câmera de perseguição, HUD compacto e disparo intencional

- A câmera acompanha suavemente a direção do dragão montado ou do personagem ao caminhar, sem ultrapassar ±180°. Arraste do mouse e analógico direito têm prioridade temporária para explorar os arredores; V realinha atrás do personagem.
- Interface de jogo compacta: missão mostra objetivo curto com detalhes sob demanda; minimapa reduzido; relógio e modo permanecem visíveis, enquanto gráficos/GPU/FPS/clima/controles ficam no botão ☰ MENU. Estábulo e barras de energia/vida permanecem acessíveis. Informações de diagnóstico e mensagens extensas não ocupam o centro do voo.
- Animação de ataque somente após disparo real autorizado; diálogo não admite tecla F como combate, teclas são soltas se a página perder visibilidade. GLBs sem Idle nunca usam Attack/Hurt como animação padrão.
- Testes regressivos adicionados para perseguição angular, animação de ataque e controles básicos do HUD.

## v1.4.3 — Novo contrato de fogo e flores instanciadas

- Novo contrato repetível de Suri: Chamas dos Faróis, três alvos atingidos com o sopro, +3 pontos ao entregar.
- Novos braseiros com sinalização clara no mapa, mira assistida de curto alcance e objetivo explicado no HUD.
- Progresso gravado por baliza, protegido contra múltiplos acertos, válido para salvamentos anteriores e reiniciado apenas no dia seguinte.
- Flores decorativas coloridas em lotes instanciados por ilha com visibilidade conforme a qualidade; sem impacto nas colisões.
- 11 testes de regressão novos, preservando os testes existentes. A GPU real ainda precisa ser avaliada.

---

## v1.4.2 — Gráficos e missões

A v1.4.2 reúne as melhorias gráficas do terreno e da água com o trabalho de orientação de missões das versões anteriores, sem apagar progressos.

- Chuva com traços finos em uma única geometria LineSegments, sem pontos quadrados; quantidade ajustada à qualidade gráfica.
- Feixes de cristais e de resgate menores e mais transparentes para evitar triângulos enormes sobre o céu.
- Objetivos com direção e distância horizontal no minimapa, próximos passos contextuais para resgate dos filhotes, sentinelas, circuitos, contratos e chefes.
- Aviso do portal das montanhas apenas ao chegar perto dele; não cobre permanentemente o minimapa.
- Mantidos água com relevo sutil, tons de terreno por altitude/declividade e a missão diária adicional de patrulha com Tavi.
- Nenhum campo novo no formato do salvamento, nenhum modelo externo obrigatório.

**Validação:** 426 testes automatizados aprovados. É necessária validação gráfica WebGL e FPS em hardware real.

---

## v1.4.1 — Missões mais claras e gráficos mais detalhados

- Bússola contextual com direção, distância, altitude e nome do objetivo, inclusive sentinelas e santuário dos filhotes.
- Tavi e missão aérea diária Vigília dos Horizontes (três balizas, retorno ao NPC, recompensa); reaberta no dia seguinte sem perder progresso.
- TerrainPalette: areia/grama/rocha em transições suaves por altura e encosta; materiais de água aprimorados sem malhas extras.
- Chuva com textura de filete transparente, em vez de sprites quadrados.
- Correção de sobreposição do aviso do portal no minimapa e indicação da vila na última missão.
- Sem novos downloads de modelos ou texturas externos.

---

## v1.4.0 — Contra-ataque, IA evasiva e física de voo

- Abertura pós-sopro do dragão gigante: dano dobrado com janela de 1,05/1,30 s, com aviso no HUD, interrupção de ataque e reação visual de cambalear.
- Ataque adicional de varredura diagonal, anunciado por anel roxo na segunda fase; até 3 projéteis de trajetória fixa.
- Sentinelas alteram rota após sofrer dano e combinam recuo e flanqueamento conforme distância e resistência.
- Suporte aerodinâmico de voo: descida suave em baixa velocidade, impulso moderado ao mergulhar e arrasto ao subir; sem modificar colisões ou progressão.
- Correção de velocidade da reação de cambalear do dragão gigante.
- Novos módulos puros: BossCounter.js, EnemyTactics.js e Airflow.js.
- 410/410 testes automatizados aprovados; alterações compatíveis com os salvamentos anteriores.
- Sem benchmark de GPU real; desempenho visual ainda exige confirmação prática.

---

## v1.3.9 — Física de contato e táticas do chefe

- Corrigido bug em que `visual.position.y` era atualizado duas vezes e escondia o efeito de contato após decolar ou pousar.
- Incluído `TerrainResponse.js`: amostragem de inclinação, flexão do dragão em encostas e tração reduzida quando caminha em terrenos inclinados.
- Incluído `BossTactics.js`: patrulha reativa à posição do jogador, com aproximação, recuo e perseguição controlada na fase avançada. Movimento limitado à arena; aviso de ataques preservado.
- Incluído `ShipSplash.js`: ondas temporárias de naufrágio de baixo custo. Somente três malhas e nenhuma luz dinâmica nova; partículas de destroços existentes preservadas.
- Carregamento/descarregamento de mapa limpa corretamente os recursos visuais. Saves e controles anteriores mantidos.
- Total de 391 testes automatizados aprovados, incluindo 13 novos. Nenhum benchmark GPU foi executado.

---

## v1.3.8 — Decolagem e aterrissagem, afundamento e patrulha do chefe

- Adicionados FlightContact.js, ShipDamage.js e BossMotion.js com regras determinísticas, testáveis sem GPU.
- Melhores movimentos das patas e asas ao encostar no solo e ao levantar voo; poeira opcional conforme qualidade e presença de chão.
- Após dois ataques, o barco afunda visualmente enquanto três fragmentos giram e descem. Destroços renderizados em um lote instanciado para os três barcos.
- O chefe movimenta-se em torno da fortaleza, altera a patrulha abaixo de 50% de vida e para durante o aviso de ataque.
- Registros de missões, contratos e salvamentos antigos mantidos.
- 378 testes passaram, nenhum erro; medição WebGL/FPS real pendente.

---

## v1.3.7 — Pouso em terrenos inclinados, impacto e batalha variada

- Introduzida inspeção de pouso com superfície caminhável, inclinação em oito pontos, velocidade e obstáculos; impede contato automático com oceano e bordas perigosas.
- Corrigida checagem da velocidade vertical: utiliza valor anterior ao bloqueio físico para não aceitar descida excessiva.
- Impulso visual em colisões fortes e estilhaços instanciados com cooldown, sem novas luzes ou objetos gráficos permanentes.
- Dragão gigante alterna disparos direcionados, leque e alturas diferentes, limitado a três projéteis por ciclo.
- Alertas específicos, cores diferentes do anel e janela de aviso de 0,95 s preservada quando a vida cai para a segunda fase.
- Total: 364 testes automatizados aprovados (26 novos), sem alterações nos salvamentos.

---

## v1.3.6 — Esquivas, combate tático e chefe danificado

- Esquiva aérea lateral com Q/R3/toque, recarga, custo de energia, tempo de invulnerabilidade e colisão mantida.
- Sentinelas com aproximação lateral limitada e previsível em vez de perseguição sempre em linha direta.
- Mira antecipatória limitada do dragão gigante: sem mísseis teleguiados, com aviso de sopro preservado.
- Três marcas luminosas e efeito de impacto no chefe conforme a resistência cai; progresso da missão continua compatível com saves antigos.
- HUD apresenta estado da esquiva e recarga.
- 18 testes de regressão novos (338 no total), sem alterar os dados salvos nem os recursos do mapa.

---

## v1.3.5 — Transição robusta e chefe sinalizado

- Regressão corrigida: chegada ao portal antes de concluir o carregamento dinâmico não deixa o jogador atravessar para uma região vazia.
- Ataque do dragão gigante agora conta com aviso visual, ciclo previsível e segunda fase acelerada. Timer de combate é reiniciado ao sair de alcance.
- Primeiro acerto nos barcos altera o visual das velas.
- Rochedos das montanhas migrados para InstancedMesh; colisores preservados.
- Geometrias e materiais compartilhados liberados uma vez durante o unload.
- 12 testes adicionais (320 no total), incluindo integração dos objetos 3D com stubs e verificações do temporizador de ataque.
- Sem alterações no formato dos salvamentos.

---

## v1.3.4 — Segunda região em streaming e batalhas de chefe

- Novo módulo carregado dinamicamente `src/world/MountainRegion.js`, com terreno montanhoso original, pedras, oceano, três barcos 3D e dragão colossal animado.
- Portal a leste: geometria, materiais e colisões da região são criados apenas quando o jogador se aproxima voando; ao voltar, recursos são liberados para PCs mais fracos.
- Campanha paralela com sequência barcos (2 disparos cada), chefe (12 disparos), retorno e recompensa não repetida; HUD e minimapa atualizados.
- Salvos antigos compatíveis: campo opcional `expedition`; a história principal, os contratos e os GLBs não são substituídos.
- Painel `⚙ GPU` para WebGL powerPreference (apenas sugestão ao navegador), resolução escalonada, sombras, antialias e identificação da GPU quando permitida.
- Testes de missão, carregamento/descarregamento, colisões, persistência e sanitização de opções. Renderização real e FPS requerem teste no navegador do usuário.

---

## v1.3.3 — Novas missões, resgate e física

- Novo ciclo de **dias numerados** persistidos sem perda de saves v1.
- Quatro contratos repetíveis por dia, com reset somente de missões concluídas e preservação de tarefas ativas.
- Nara é uma nova moradora; correio, ervas, fragmentos de minério e suprimentos contam com rotas alternadas a cada dia.
- Missão de filhotes não é mais um simples voo por proximidade: aproximação lenta, estabilização, recolhimento, transporte ao santuário e entrega individual.
- Filhote transportado e progresso de resgate persistem em save, inclusive após reinicialização.
- Física de descida gradual e inclinação visual suave do personagem em terrenos irregulares.
- Luzes locais não essenciais desligadas em gráficos LEVE/EQUILIBRADO para reduzir custo.
- Quadro de missões diárias adicionado ao estábulo; minimapa mostra santuário durante transporte.
- 292 testes automatizados aprovados, incluindo execução simulada completa da missão; renderização GPU não validada neste ambiente.

---

## v1.3.2 — Renderização, alocações do combate e benchmark comparativo

- `ReusableSlots.js`: pool de objetos de capacidade fixa, com retirada, reciclagem e limitação de instâncias ativas.
- `Effects.js`: partículas de fogo/explosões usam vetores pré-alocados e slot reutilizável; mantém instancing por tipo.
- `Game.js`: projéteis pré-criados, com reciclagem do registro e do vetor de velocidade; mira automática evita clones e arrays intermediários.
- `GraphicsBenchmark.js`: medição real de quadros no navegador, 0,8 s de aquecimento + 4 s de amostra por perfil, percentual 1% low e latência p95; resultados copiáveis no painel.
- Durante o benchmark a jogabilidade/IA fica pausada para manter a mesma cena e não causar mortes ou mudanças na progressão; ao finalizar/cancelar os gráficos anteriores são restaurados.
- Novos atalhos `B` e botões no painel F3. Sem mudança em saves ou controles anteriores.
- 269 testes automatizados aprovados (17 testes adicionais); sem medição real de FPS em GPU neste ambiente.

---

# v1.3.1 — Malhas simplificadas, animações e combate com menos alocações

- Novo módulo `src/entities/DragonProxy.js`: proxy geométrico com 5 malhas, poucas faces, geometrias compartilhadas, materiais reutilizados e sem sombras.
- Dragões selvagens e sentinelas alternam automaticamente entre modelo detalhado, proxy e ocultação usando o LOD já existente (qualidade de vídeo, distância e direção da câmera).
- Preservadas a lógica de IA e vínculo, as colisões, o combate próximo e as posições dos grupos originais.
- Herói procedural com respiração de repouso, pivô animado na cabeça e articulação aprimorada dos joelhos em corrida e montaria.
- Inimigos reutilizam vetores para perseguição e disparos, com menos objetos temporários por quadro.
- Painel F3 indica quantos dragões estão com malha simplificada.
- 252 testes automatizados: 238 anteriores + 14 novos, incluindo quatro testes de construção real de proxies com implementação mock da API 3D.
- Limitação: sem medição FPS em dispositivo real ou validação visual de todas as trocas LOD via WebGL; não é um LOD de rig completo.

---

## v1.3.0 — LOD de personagens e atualização inteligente

- Dragões selvagens, sentinelas e moradores passam a usar controle de visibilidade por distância e direção da câmera.
- Animações em média distância limitadas a 10 Hz; próximas, mantidas por quadro; distantes/fora de visão, omitidas.
- IA de sentinelas em combate próximo preservada sem atrasar ataques. Patrulhas longínquas recebem atualização de intervalo variável conforme a qualidade, sem alterar missões.
- Painel F3 informa número de personagens ativos e quantos têm animação de baixa frequência.
- Regras reunidas em `ActorLOD.js` com testes de segurança, combate, visão e recuperação de atualização ao aproximar.
- 238 testes automatizados aprovados, 0 falhas. Não foi possível realizar benchmark visual em GPU real.

---

## v1.2.9 — Desempenho do cenário e culling seguro

- Nuvens: substituídos 125 Mesh individuais por um InstancedMesh único; atualizações das matrizes reduzidas a 10–60 Hz conforme qualidade, usando animação contínua e acumulada para evitar saltos ao mudar o vento.
- Floresta: batches de árvores e pedras organizados por ilha para frustum culling mais eficaz. Matrizes estáticas são criadas apenas na carga inicial.
- Grama: batches existentes por ilha passam a ocultar detalhes distantes em LEVE/EQUILIBRADO. Em DETALHADO, mantêm toda a vegetação.
- Distância de detalhe adaptada à altura da câmera e com histerese de 24 metros. Apenas visual é ocultado: colisões e missões continuam ativas.
- F3 mostra o número de ilhas com vegetação ativa e indica nuvens desenhadas em um lote.
- 13 testes novos de política de visibilidade, animação de nuvens, regressões e integração; total: 219 testes.
- Resultados de FPS precisam ser confirmados em GPUs físicas e no navegador WebGL.

---

## v1.2.8 — Confiabilidade, estabilidade e diagnóstico F3

- Corrigida confirmação prematura da gravação de GLB no armazenamento local; o resultado agora depende de transação concluída.
- Corrigida a substituição do modelo recém-importado por modelo antigo salvo após carregamento assíncrono.
- Tela de erro recuperável após exceção no quadro, com opção de recarregar, e avisos para perda de contexto WebGL.
- Diagnóstico F3 de chamadas de desenho, triângulos, uso de GPU, projéteis, partículas e FPS para reproduzir travamentos em PCs fracos.
- Trabalho gráfico pausado quando a aba estiver oculta, sem acumular tempo de simulação.
- 206 testes: 196 anteriores + 10 regressões novas. Sem regressões encontradas nos testes automatizados.
- Chromium no ambiente de teste bloqueou acesso ao servidor local; não há confirmação de ganho FPS real por GPU.

---

## v1.2.7 — Importador GLB real

- Novo painel no estábulo: importar `.glb` do PC, testar demonstração e remover modelo.
- Validação de assinatura, estrutura glTF 2.0 e limite de tamanho com mensagens de erro claras.
- Loader oficial Three.js r180 com addons locais, fallback de CDN e configuração de cache nos inicializadores.
- GLB com malhas skinned agora é clonado corretamente para a versão montada, com fallback seguro para rigs.
- Importação atômica: se der erro, o personagem anterior permanece; animações Idle, Walk, Run e Ride quando presentes.
- IndexedDB guarda GLBs pessoais pequenos localmente e restaura o modelo depois de recarregar a página.
- Modelo de teste original em `assets/models/hero-demo.glb`; sem assets de terceiros incluídos.
- Testes de GLB, modelo corrompido, carregador e interface adicionados; salva missões e jogo sem modificar o formato.
- WebGL deve ser confirmado no navegador; teste com modelos reais mais complexos ainda depende do hardware do jogador.

# v1.2.6 — Desempenho e estabilidade do fogo

- Corrigido gargalo de projéteis: reutilização de malhas, limite de objetos ativos e eliminação de fontes de luz por disparo.
- Quatro malhas instanciadas substituem centenas de objetos individuais de partículas, com limites específicos por qualidade.
- Perfil LEVE mais agressivo, autoqualidade conservadora, menos atualização do minimapa e da chuva.
- Cálculo de FPS corrigido para usar tempo real do navegador; desempenho abaixo da meta reduz a qualidade automaticamente.
- Nós de áudio são desligados após efeitos para evitar acumulação.
- 14 testes novos com regressão de desempenho e políticas de projéteis; total de 187 testes aprovados.
- Não é garantida performance fixa em hardware não testado; teste visual WebGL e controle físico permanecem pendentes de validação direta.

---

# v1.2.5 — Controle, personagem e arquitetura

- Gamepad API padrão com suporte a Xbox/PlayStation/USB/Bluetooth, analógicos com deadzone e câmera independente.
- Gatilhos analógicos de aceleração e freio, botões de voo, combate, interações e menu. Ações de botão executam só no momento de pressionar e se soltam ao desconectar o controle.
- Navegação do estábulo pelo direcional do controle, com A para confirmar e B para fechar, sem remover teclado/toque.
- Personagem procedural aprimorado: olhos, sobrancelhas, gorro, roupa, tiras, braços articulados com cotovelos e pernas com joelhos e botas.
- Código separado em entrada/gamepad, visual, movimento, e carregador opcional de GLB; integração preparada para rigs e animações (Idle/Walk/Run) com fallback.
- Fontes externas CC0 pesquisadas e documentadas, sem redistribuir modelos sem download/autorização explícita.
- Salvamentos compatíveis com versões anteriores; novas baterias de testes mantêm a campanha e as colisões intactas.

---

# v1.2.4 — Contatos mais precisos com o cenário

- Casas: corpo com caixa 6×5 (ajustada pelo tamanho de cada construção), telhado poligonal separado e afunilado em altura, em vez de um único cilindro largo.
- Caixotes: caixa orientada conforme a rotação visual; menos colisões invisíveis nas esquinas.
- Cinco monumentos: base heptagonal, pilar pentagonal e redução de seção no alto, alinhados às malhas 3D.
- Andar, câmera, voo, recuperação de saves e interação de desmontagem compartilham o mesmo detector de colisão, com broad-phase em raio circunscrito.
- Corrigido bloqueio indevido no chão causado por telhados elevados; ajustado raio do broad-phase das cabanas para incluir todos os cantos.
- Preservados os volumes circulares da vegetação, animações, missões e formato dos salvamentos.
- Testes: 138 existentes + 13 cenários novos = 151 testes automatizados, execução de verificação de código e servidor HTTP.
- Limitações: colisão ainda aproximada (caixas e polígonos), sem física de triângulos/ossos do dragão; renderização WebGL exige verificação visual adicional.

---

# Asas de Brumária v1.2.3 — Colisão de câmera e voo

- Câmera de terceira pessoa agora verifica todo o segmento entre o personagem e a posição desejada; não basta avaliar a altura no destino.
- Câmera recua automaticamente antes de construções, monumentos, árvores e terreno intermediário, incluindo durante o movimento suavizado.
- Dragão em voo agora aplica colisão contínua e combinada em X/Y/Z com volumes e alturas dos obstáculos. Evita atravessar paredes durante turbo, descer através de pedras ou subir através de tetos.
- Mantidos o pouso, a desaceleração ao colidir e os controles de voo, sem mudar o formato dos salvamentos e missões.
- Dez novos testes de regressão em `tests/flight-camera-v123.test.js` (total: 138), além da checagem de sintaxe e imports.
- Limites conhecidos: volumes de colisão são cilindros aproximados; a renderização gráfica completa precisa de verificação em computador com WebGL.

---

## v1.2.2 — Colisão nos monumentos

- Cinco monumentos (inclusive o grande obelisco mostrado na captura) agora registram dois volumes sólidos com altura: pedestal e coluna.
- Passagem de personagens através da pedra bloqueada, preservando o deslize ao contornar a base e o voo por cima das partes baixas.
- Ao retomar saves antigos, personagens e dragões dentro de volumes físicos são reposicionados para o ponto seguro mais próximo.
- Testes específicos para corrida, voo, deslizamento, restauração de saves e ausência de colisores faltantes.

# v1.2.1 — Correção da plataforma central

- Terreno da vila nivelado sob toda a plataforma, com transição suave ao relevo natural.
- Plataforma desenhada como cilindro de laterais retas (24 segmentos) para coincidir com seu piso físico.
- Colisão de apoio inclui o raio dos pés do personagem (0,52 m) e a base do dragão (1,65 m), evitando atravessar as bordas.
- Alturas renderizadas e calculadas usam a mesma função, inclusive após carregar um save.
- Acrescentados cinco testes de regressão; 120 testes aprovados.
- A atualização mantém missões e dados salvos. A execução gráfica WebGL ainda requer validação manual.

---

# Asas de Brumária v1.2.0 — Colisões da Vila e Piso Sólido

- A plataforma do estábulo ganhou altura de apoio real para o herói, o dragão e a câmera, eliminando o piso meramente visual.
- Caixas, postes, fogueira e moradores agora registram volumes sólidos de colisão. Preserva árvores, pedras e casas.
- Movimento em solo limita a subida máxima por passo e continua deslizando ao longo de paredes; evita escalar desníveis altos instantaneamente.
- Desmontagem procura local acessível e livre de obstáculos; se não existir, avisa e mantém o herói montado.
- Carregamento de posição e respawn respeitam o piso elevado, sem alterar o formato de saves anteriores.
- Testes de regressão em `tests/collisions-v120.test.js` e suíte anterior preservados.
- Limitação: física aproximada baseada em círculos e alturas; não há colisão exata de malha nem simulação rígida completa.

---

# Asas de Brumária — Histórico

## v1.1.0 — Asas Articuladas e Câmera Livre

- Rig hierárquico das asas em ombro, cotovelo e punho: 3 segmentos animados por espécie, com malha interna/externa/terminal que acompanha os pivôs.
- Patas dianteiras articuladas com ombro, punho e garras.
- Novo controlador orbital: arrastar para girar, roda para zoom, V para restaurar a vista, limites seguros de ângulo e zoom.
- Estábulo 3D atualizado para repetir a mesma pose da montaria.
- Import map de Three.js escolhido dinamicamente: arquivo local opcional, jsDelivr e unpkg; mensagem clara ao falhar WebGL/CDN.
- Novo iniciador Windows via PowerShell/HttpListener (sem Python). Ambos inicializadores tentam cache local do Three.js.
- Preservados HUD, missões, progresso e chave do save sem mudança de formato.
- 106 testes Node.js aprovados; HTTP dos arquivos locais aprovado; WebGL e PowerShell ainda não puderam ser executados neste ambiente de teste.

## v1.0.0 — Vínculos Vivos e Voo Assistido (15/10/2026)
- Domesticação comportamental: a calma aumenta com proximidade e velocidade adequada; não é mais suficiente apertar E imediatamente.
- Personalidades: Faísca se aproxima facilmente, Zéfiro demanda mais paciência e Neblina foge de corridas, exigindo passos lentos (Shift no PC, DEVAGAR no celular) ou espera.
- Estados temporários de animação: observando, tranquilo, assustado; reações de asas, cabeça e mandíbula; respiração e placas dorsais na geometria dos selvagens.
- Controle de voo mais gradual: suavização exponencial de direção (independente do FPS) e pouso assistido em baixa velocidade próximo ao terreno.
- Feedback de interação no HUD, estábulo e interface para toque.
- Save v1 preservado; calma temporal não é persistida, vínculos definitivos continuam salvos.
- 95 testes automatizados aprovados. HTTP verificado. Renderização WebGL não pôde ser confirmada no Chromium deste ambiente (falha EGL/ANGLE e CDN inacessível).
- Não houve publicação em serviço externo. Three.js continua importado do CDN e precisa de internet.

# Histórico de versões

## v0.9.0 — Encontro com os Selvagens

- Faísca, Zéfiro e Neblina aparecem em três ilhas com animações de asas, cabeça e cauda e detalhes individuais.
- Domesticação com três interações a pé, recarga curta e proteção contra recompensas duplicadas.
- Amizades dão um ponto e podem desbloquear Brasa e Raio gratuitamente.
- Minimapa com pins lilases e lista de amizades no estábulo.
- Salvamento v1 retrocompatível, servidor Python com porta de hospedagem e arquivo .replit.
- 83 testes automatizados; endpoints HTTP validados, WebGL não verificado neste ambiente.


## v0.8.0 — Voo Vivo e Performance

- Lotes instanciados para árvores e rochas do arquipélago: cinco malhas de folhagem/rocha substituem a criação de uma malha por tronco, copa ou rocha. Colisores originais continuam ativos.
- Movimento de voo mais estável, com curvas moderadas em velocidade elevada, corpo inclinado com amortecimento, cauda e pontas de asa reagindo ao giro, e patas com transições de decolagem e pouso.
- Anatomia procedural do dragão ganha dentes articulados à mandíbula, cristas cervicais e garras nas extremidades das asas.
- Sistema gráfico com perfis automático, leve, equilibrado e detalhado, controle G/botão no HUD, ajuste de pixel ratio, sombras no nível leve e seleção persistente separada do save.
- 71 testes Node aprovados, incluindo 13 novos para física visual, perfis/histerese e integração de lotes. Sem validação visual completa de WebGL, pois o CDN do Three.js não é alcançável neste ambiente.



## v0.7.0 — O Despertar dos Céus

- Relógio ambiental de 12 minutos, sol/lua/estrelas com transição de iluminação misturada ao clima; HUD e atalho N.
- Vento agora interfere suavemente no voo acima da altitude mínima, até 3,8 m/s, sem contornar colisões.
- Estábulo com prévia 3D interativa dos modelos procedurais de Nimbo, Brasa e Raio; visualização sem compra.
- Salvamento v1 compatível acrescido do estado do dia/noite.
- 58 testes automatizados aprovados; arquivos locais respondendo por HTTP. WebGL completo ainda não validado em browser automatizado.

## v0.6.0 — Céus da Tempestade

- Quatro estados climáticos graduais: céu aberto, ventos, chuva e tempestade, com iluminação e neblina adaptadas.
- Chuva local com `THREE.Points` e relâmpagos ocasionais. Tecla C alterna o clima manualmente.
- Nimbo, Brasa e Raio ganham ornamentos específicos, diferentes detalhes na silhueta e reações ao combate.
- Cinco marcos de descoberta nas ilhas (totens/losangos no mapa), cada um valendo +1 ponto uma vez por partida.
- Extensão compatível de salvamento para clima e descobertas no mesmo formato v1.
- 44 testes aprovados (34 anteriores + 10 novos), incluindo saves antigos, clima, exploração e recompensas únicas.
- Servidor HTTP local verificado; execução WebGL total não testada por bloqueio do navegador automatizado e inacessibilidade do CDN externo no contêiner.


## v0.5.0 — Terras Vivas

- Colisões circulares com árvores, rochedos e casas da vila para caminhada e dragão próximo ao solo; verificação de altura para liberar sobrevoo de obstáculos.
- Resolução por passos de varredura para evitar atravessar obstáculos em alta velocidade, deslizamento junto às bordas, recuperação ao sair de volumes sobrepostos por saves antigos e filtragem espacial de colisores na trajetória.
- Decolagem e descida com aceleração vertical suave, pouso animado, quatro poses de voo e pontas das asas móveis independentemente da base.
- Dragão com padrões de pele e membrana produzidos por CanvasTexture/UV, escamas geométricas no dorso, sela com arreios, sobrancelhas, olhos com piscar sincronizado e mais ornamentos de cabeça.
- Espuma costeira nas cinco ilhas, vegetação variada em meshes instanciados e novos objetos decorativos na vila.
- HUD apresenta estado de decolagem/pouso e nome do dragão ativo na resistência.
- 34 testes automatizados aprovados (23 anteriores + 11 novos), incluindo colisão em passo longo, deslizamento, altitude, save sobreposto e fases de voo.
- Conserva 7 missões, 2 contratos, 3 dragões, circuitos e salvamento v1. A renderização final WebGL ainda precisa ser validada em navegador com acesso ao CDN.


## v0.4.0 — Vila dos Domadores

- Três NPCs originais com modelos procedurais, placas de identificação, gestos e diálogos (Iara, Lume e Borin).
- Dois contratos paralelos jogáveis com coleta contextualizada, retorno ao NPC, recompensa única e marcadores no mundo/minimapa.
- Circuito da Tempestade com cinco checkpoints, 80 segundos e velocidade mínima, desbloqueado após o primeiro treino.
- Dragão aprimorado com cauda encadeada em seis segmentos, cabeça/mandíbula móveis, patas articuladas, olhos animados e batimento de asas adaptado à planagem.
- Persistência de contratos compatível com save v0.3.0; melhor feedback visual no HUD e botão contextual para celular.
- 23 testes de lógica e integridade aprovados; renderização completa ainda exige validação manual com WebGL.


## v0.3.0 — Estábulo dos Dragões

- Três espécies/perfis selecionáveis (Nimbo, Brasa e Raio) com aparência procedural, velocidade, energia e fogo específicos.
- Estábulo na vila: desbloqueios, pontos, compra de habilidades com três níveis e botões para celular.
- Circuito com três aros cronometrados e recompensa renovável.
- Sétima missão: Prova do Domador.
- Salvamento automático e manual em `localStorage`, restauração de missões, inimigos, progressão e personagem.
- Melhorias de fogo escalável, cores de projéteis e informação de energia total no HUD.
- Correção de normalização da tecla Ctrl; correção de save com vida fracionária dos inimigos.
- 17 testes lógicos aprovados; arquivos do servidor HTTP local verificados.

## v0.2.0 — Batalha das Sentinelas

- IA de três dragões inimigos com patrulha, perseguição, desvio, ajuste de altitude e disparos.
- Dragões adversários procedurais com asas, cauda e cabeça animadas.
- Resistência de Nimbo, dano, imunidade temporária e reaparecimento no vilarejo.
- Combate entre equipes com colisão contínua de projéteis e assistência leve de mira.
- Efeitos de impacto, dano e explosões; novos sons gerados por WebAudio.
- Missões 5 e 6: Sentinelas da Tormenta e Filhotes Perdidos.
- Minimapa e HUD ampliados, com sinalização de inimigos e de filhotes.
- Erros de inicialização do Three.js são exibidos ao jogador.
- Nove testes de lógica e verificações de módulos/HTML.

## v0.1.0 — Primeira Conexão

- Arquipélago 3D de cinco ilhas, Nimbo e herói.
- Montaria, caminhada, voo livre, turbo, fogo e controles touch.
- Quatro missões iniciais e efeitos WebAudio.
