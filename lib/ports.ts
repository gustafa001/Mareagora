/**
 * MareAgora Ports Database
 * Mapeamento de portos brasileiros para arquivos de dados JSON
 */

export interface PortCamera {
  title: string;
  sourceName: string;
  sourceUrl: string;
  // Use videoId para uma live com ID fixo (raramente muda).
  // Use channelId (formato UC...) para canais que reiniciam a
  // transmissão com frequência — o embed sempre pega a live atual
  // do canal, então não quebra quando o videoId muda.
  videoId?: string;
  channelId?: string;
  // Marque como false pra esconder a câmera sem apagar os dados dela
  // (ex: embed bloqueado pelo dono, live fora do ar por um tempo).
  // Omitido ou true = ativa.
  active?: boolean;
}

export interface Port {
  id: string;
  name: string;
  cityName: string; // Nome amigável para <title>, <h1> e SEO
  slug: string;
  state: string;
  region: 'norte' | 'nordeste' | 'sudeste' | 'sul' | 'especial';
  dhnId: string;
  lat: number;
  lon: number;
  offsetMinutes?: number;
  /**
   * Fuso da tábua em minutos (o "Fuso" impresso pela Marinha). Ausente = Brasília
   * (-180). Os horários em data/mare são locais, então o "agora" também precisa ser.
   */
  utcOffsetMin?: number;
  searchNames?: string[];
  referencePortSlug?: string;
  /**
   * Fonte oficial (ex.: tábua DHN/CHM, ponto e edição) que justifica o offsetMinutes.
   * Enquanto estiver ausente, o local derivado é tratado como ESTIMADO na interface.
   * Só preencha com fonte verificável — nunca com distância ou analogia.
   */
  offsetSource?: string;
  cameras?: PortCamera[];
}

export const PORTS: Port[] = [

  // ── Região Norte ──────────────────────────────────────────────────────────
  { id: '1',  name: 'Porto de Belém (Val de Cães)',              cityName: 'Belém',                    slug: 'porto-de-belem',                       state: 'PA',  region: 'norte',    lat: -1.395917,  lon: -48.492583, dhnId: '10519' },
  { id: '2',  name: 'Ilha do Mosqueiro',                         cityName: 'Ilha do Mosqueiro',        slug: 'ilha-do-mosqueiro',                    state: 'PA',  region: 'norte',    lat: -1.165389,  lon: -48.474111, dhnId: '10525' },
  { id: '3',  name: 'Porto de Vila do Conde',                    cityName: 'Vila do Conde',            slug: 'porto-de-vila-do-conde',               state: 'PA',  region: 'norte',    lat: -1.539139,  lon: -48.753278, dhnId: '10566' },
  { id: '4',  name: 'Atracadouro de Breves',                     cityName: 'Breves',                   slug: 'atracadouro-de-breves',                state: 'PA',  region: 'norte',    lat: -1.691667,  lon: -50.483333, dhnId: '10571' },
  { id: '5',  name: 'Porto de Santana',                          cityName: 'Santana',                  slug: 'porto-de-santana',                     state: 'AP',  region: 'norte',    lat: -0.061361,  lon: -51.167750, dhnId: '10615', searchNames: ['macapa', 'macapá', 'santana'] },
  { id: '6',  name: 'Igarapé Grande do Curuá',                   cityName: 'Igarapé do Curuá',         slug: 'igarape-grande-do-curua',              state: 'PA',  region: 'norte',    lat:  0.763333,  lon: -50.118694, dhnId: '10656' },
  { id: '7',  name: 'Barra Norte do Rio Amazonas - Arco Lamoso', cityName: 'Barra Norte do Amazonas',  slug: 'barra-norte-arco-lamoso',              state: 'PA',  region: 'norte',    lat:  1.435000,  lon: -49.221667, dhnId: '10657' },
  { id: '8',  name: 'Fundeadouro de Salinópolis',                cityName: 'Salinópolis',              slug: 'fundeadouro-de-salinopolis',           state: 'PA',  region: 'norte',    lat: -0.616667,  lon: -47.350000, dhnId: '20520' },
  { id: '9',  name: 'Ilha dos Guarás',                           cityName: 'Ilha dos Guarás',          slug: 'ilha-dos-guaras',                      state: 'PA',  region: 'norte',    lat: -0.598333,  lon: -47.915000, dhnId: '20535' },

  // ── Região Nordeste ───────────────────────────────────────────────────────
  { id: '10', name: 'Porto de Itaqui',                           cityName: 'São Luís (Itaqui)',        slug: 'porto-de-itaqui',                      state: 'MA',  region: 'nordeste', lat: -2.575472,  lon: -44.369806, dhnId: '30110' },
  { id: '11', name: 'São Luís',                                  cityName: 'São Luís',                 slug: 'sao-luis',                             state: 'MA',  region: 'nordeste', lat: -2.526667,  lon: -44.311667, dhnId: '30120' },
  { id: '12', name: 'Porto de Tutóia',                           cityName: 'Tutóia',                   slug: 'porto-de-tutoia',                      state: 'MA',  region: 'nordeste', lat: -2.765000,  lon: -42.275000, dhnId: '30140' },
  { id: '13', name: 'Terminal da Ponta da Madeira',              cityName: 'São Luís (Ponta da Madeira)', slug: 'terminal-da-ponta-da-madeira',      state: 'MA',  region: 'nordeste', lat: -2.565278,  lon: -44.378028, dhnId: '30149' },
  { id: '14', name: 'Terminal da Alumar',                        cityName: 'São Luís (Alumar)',        slug: 'terminal-da-alumar',                   state: 'MA',  region: 'nordeste', lat: -2.678278,  lon: -44.358389, dhnId: '30156' },
  { id: '15', name: 'Porto de Luís Correia',                     cityName: 'Luís Correia',             slug: 'porto-de-luis-correia',                state: 'PI',  region: 'nordeste', lat: -2.851667,  lon: -41.645000, dhnId: '30225' },
  { id: '16', name: 'Terminal Portuário de Pecém',               cityName: 'Pecém',                    slug: 'terminal-portuario-do-pecem',          state: 'CE',  region: 'nordeste', lat: -3.535694,  lon: -38.797833, dhnId: '30337' },
  { id: '17', name: 'Porto de Mucuripe - Fortaleza',             cityName: 'Fortaleza',                slug: 'porto-de-mucuripe-fortaleza',          state: 'CE',  region: 'nordeste', lat: -3.715250,  lon: -38.477389, dhnId: '30340' },
  { id: '18', name: 'Porto de Areia Branca - Termisa',           cityName: 'Areia Branca',             slug: 'porto-de-areia-branca-termisa',        state: 'RN',  region: 'nordeste', lat: -4.825000,  lon: -37.040000, dhnId: '30407' },
  { id: '19', name: 'Porto de Guamaré',                          cityName: 'Guamaré',                  slug: 'porto-de-guamare',                     state: 'RN',  region: 'nordeste', lat: -5.106250,  lon: -36.317222, dhnId: '30443' },
  { id: '20', name: 'Porto de Macau',                            cityName: 'Macau',                    slug: 'porto-de-macau',                       state: 'RN',  region: 'nordeste', lat: -5.100528,  lon: -36.673833, dhnId: '30445' },
  { id: '21', name: 'Porto de Natal',                            cityName: 'Natal',                    slug: 'porto-de-natal',                       state: 'RN',  region: 'nordeste', lat: -5.766667,  lon: -35.201667, dhnId: '30462' },
  { id: '22', name: 'Porto de Cabedelo',                         cityName: 'Cabedelo',                 slug: 'porto-de-cabedelo',                    state: 'PB',  region: 'nordeste', lat: -6.970278,  lon: -34.840667, dhnId: '30540' },
  { id: '23', name: 'Porto do Recife',                           cityName: 'Recife',                   slug: 'porto-do-recife',                      state: 'PE',  region: 'nordeste', lat: -8.056778,  lon: -34.866472, dhnId: '30645' },
  { id: '24', name: 'Porto de Suape',                            cityName: 'Suape',                    slug: 'porto-de-suape',                       state: 'PE',  region: 'nordeste', lat: -8.393333,  lon: -34.960000, dhnId: '30686' },
  { id: '25', name: 'Porto de Maceió',                           cityName: 'Maceió',                   slug: 'porto-de-maceio',                      state: 'AL',  region: 'nordeste', lat: -9.683167,  lon: -35.725111, dhnId: '30725' },
  { id: '26', name: 'Terminal Marítimo Inácio Barbosa',          cityName: 'Barra dos Coqueiros',      slug: 'terminal-maritimo-inacio-barbosa',     state: 'SE',  region: 'nordeste', lat: -10.842778, lon: -36.917944, dhnId: '30810' },
  { id: '27', name: 'Capitania dos Portos de Sergipe',           cityName: 'Aracaju',                  slug: 'capitania-dos-portos-de-sergipe',      state: 'SE',  region: 'nordeste', lat: -10.920000, lon: -37.045889, dhnId: '30825', searchNames: ['aracaju', 'rio sergipe'] },
  { id: '29', name: 'Porto Madre de Deus',                       cityName: 'Madre de Deus',            slug: 'porto-de-madre-de-deus',               state: 'BA',  region: 'nordeste', lat: -12.749778, lon: -38.623694, dhnId: '40118' },
  { id: '30', name: 'Base de Aratu',                             cityName: 'Aratu',                    slug: 'porto-de-aratu',                       state: 'BA',  region: 'nordeste', lat: -12.794611, lon: -38.494194, dhnId: '40135' },
  { id: '31', name: 'Porto de Salvador',                         cityName: 'Salvador',                 slug: 'porto-de-salvador',                    state: 'BA',  region: 'nordeste', lat: -12.973750, lon: -38.517222, dhnId: '40141' },
  { id: '32', name: 'Porto de Ilhéus',                           cityName: 'Ilhéus',                   slug: 'porto-de-ilheus',                      state: 'BA',  region: 'nordeste', lat: -14.780361, lon: -39.026833, dhnId: '40145' },

  // ── Região Sudeste ────────────────────────────────────────────────────────
  { id: '28', name: 'Fernando de Noronha',                       cityName: 'Fernando de Noronha',      slug: 'arquipelago-de-fernando-de-noronha',   state: 'PE',  region: 'especial', lat: -3.833333,  lon: -32.403333, dhnId: '30955', utcOffsetMin: -120 },
  { id: '33', name: 'Terminal da Barra do Riacho',               cityName: 'Aracruz',                  slug: 'terminal-de-barra-do-riacho',          state: 'ES',  region: 'sudeste',  lat: -19.838639, lon: -40.059722, dhnId: '40240', searchNames: ['aracruz', 'regencia', 'regência', 'barra do riacho'] },
  { id: '34', name: 'Porto de Tubarão',                          cityName: 'Vitória (Tubarão)',        slug: 'porto-de-tubarao',                     state: 'ES',  region: 'sudeste',  lat: -20.288778, lon: -40.243694, dhnId: '40255' },
  { id: '35', name: 'Porto de Vitória',                          cityName: 'Vitória',                  slug: 'porto-de-vitoria',                     state: 'ES',  region: 'sudeste',  lat: -20.321667, lon: -40.335944, dhnId: '40256' },
  { id: '37', name: 'Terminal da Ponta do Ubu',                  cityName: 'Anchieta',                 slug: 'terminal-da-ponta-do-ubu-i',           state: 'ES',  region: 'sudeste',  lat: -20.787833, lon: -40.570389, dhnId: '40292' },
  { id: '38', name: 'Terminal de Imbetiba',                      cityName: 'Macaé',                    slug: 'terminal-maritimo-de-imbetiba',        state: 'RJ',  region: 'sudeste',  lat: -22.385000, lon: -41.770000, dhnId: '50116', searchNames: ['macae', 'macaé', 'imbetiba'] },
  { 
    id: '39', name: 'Rio de Janeiro - Ilha Fiscal', cityName: 'Rio de Janeiro', slug: 'rio-de-janeiro-fiscal', state: 'RJ', region: 'sudeste', lat: -22.896694, lon: -43.166000, dhnId: '50140'
  },
  { id: '40', name: 'Porto de Itaguaí',                          cityName: 'Itaguaí',                  slug: 'porto-de-itaguai',                     state: 'RJ',  region: 'sudeste',  lat: -22.932083, lon: -43.842278, dhnId: '50145' },
  { id: '41', name: 'Porto do Forno',                            cityName: 'Arraial do Cabo',          slug: 'porto-do-forno',                       state: 'RJ',  region: 'sudeste',  lat: -22.972667, lon: -42.013861, dhnId: '50156' },
  { id: '42', name: 'Terminal da Ilha Guaíba',                   cityName: 'Mangaratiba',              slug: 'terminal-da-ilha-guaiba',              state: 'RJ',  region: 'sudeste',  lat: -22.999778, lon: -44.031639, dhnId: '50165' },
  { id: '43', name: 'Porto do Açu',                              cityName: 'São João da Barra',        slug: 'porto-do-acu',                         state: 'RJ',  region: 'sudeste',  lat: -21.813333, lon: -40.998333, dhnId: '50169' },
  { id: '44', name: 'Porto de Angra dos Reis',                   cityName: 'Angra dos Reis',           slug: 'porto-de-angra-dos-reis',              state: 'RJ',  region: 'sudeste',  lat: -23.012889, lon: -44.314722, dhnId: '50170' },
  { id: '45', name: 'Porto de São Sebastião',                    cityName: 'São Sebastião',            slug: 'porto-de-sao-sebastiao',               state: 'SP',  region: 'sudeste',  lat: -23.810000, lon: -45.398333, dhnId: '50210' },
  { 
    id: '46', name: 'Porto de Santos', cityName: 'Santos', slug: 'porto-de-santos', state: 'SP', region: 'sudeste', lat: -23.956778, lon: -46.308111, dhnId: '50228',
    cameras: [
      { title: 'Canal 1 - Santos ao Vivo', sourceName: 'YouTube', sourceUrl: 'https://www.youtube.com/live/CkHrJQGVukI', videoId: 'CkHrJQGVukI' }
    ]
  },

  // Litoral Norte de SP — referência São Sebastião (dhnId 50210)
  // ATENÇÃO: offsetMinutes abaixo é um placeholder (0) — não verificado contra tábua oficial da Marinha.
  { id: '65', name: 'Ubatuba', cityName: 'Ubatuba', slug: 'ubatuba', state: 'SP', region: 'sudeste', lat: -23.433611, lon: -45.083889, dhnId: '50210', offsetMinutes: 0, searchNames: ['ubatuba', 'itamambuca', 'prumirim', 'vermelha do norte'], referencePortSlug: 'porto-de-sao-sebastiao' },

  // Litoral de SP — referência Porto de Santos (dhnId 50228)
  { 
    id: '57', name: 'Guarujá', cityName: 'Guarujá', slug: 'guaruja', state: 'SP', region: 'sudeste', lat: -23.993056, lon: -46.257778, dhnId: '50228', offsetMinutes:  0, searchNames: ['guaruja', 'guarujá', 'enseada', 'pitangueiras'], referencePortSlug: 'porto-de-santos',
    cameras: [
      { title: 'Guarujá - Praia das Pitangueiras ao Vivo', sourceName: 'Marcelo Praia Grande e Região', sourceUrl: 'https://www.youtube.com/live/q5jrRV0Tc-Y', videoId: 'q5jrRV0Tc-Y' }
    ]
  },
  { id: '58', name: 'São Vicente',             cityName: 'São Vicente',             slug: 'sao-vicente',               state: 'SP', region: 'sudeste', lat: -23.964444, lon: -46.391944, dhnId: '50228', offsetMinutes:  0, searchNames: ['sao vicente', 'são vicente'], referencePortSlug: 'porto-de-santos',
    cameras: [
      { title: 'Praia do Itararé (São Vicente) ao Vivo', sourceName: 'Tem Onda', sourceUrl: 'https://www.youtube.com/live/qqcsE-v9Cac', videoId: 'qqcsE-v9Cac', channelId: 'UCXXjkrL-Ue7P_cc8KG61l1g' },
      { title: 'Praia dos Milionários (São Vicente) ao Vivo', sourceName: 'Olhar 013', sourceUrl: 'https://www.youtube.com/live/IxCB3lABJEs', videoId: 'IxCB3lABJEs' }
    ]
  },
  { id: '59', name: 'Praia Grande', cityName: 'Praia Grande', slug: 'praia-grande', state: 'SP', region: 'sudeste', lat: -24.005833, lon: -46.412222, dhnId: '50228', offsetMinutes:  5, searchNames: ['praia grande', 'aviação', 'real'], referencePortSlug: 'porto-de-santos' },
  { id: '60', name: 'Bertioga',                cityName: 'Bertioga',                slug: 'bertioga',                  state: 'SP', region: 'sudeste', lat: -23.854444, lon: -46.138611, dhnId: '50228', offsetMinutes: 15, searchNames: ['bertioga'], referencePortSlug: 'porto-de-santos' },
  { id: '61', name: 'Riviera de São Lourenço', cityName: 'Riviera de São Lourenço', slug: 'riviera-de-sao-lourenco',   state: 'SP', region: 'sudeste', lat: -23.833333, lon: -46.033333, dhnId: '50228', offsetMinutes: 15, searchNames: ['riviera', 'riviera de sao lourenco', 'são lourenço'], referencePortSlug: 'porto-de-santos' },
  { id: '62', name: 'Mongaguá',                cityName: 'Mongaguá',                slug: 'mongagua',                  state: 'SP', region: 'sudeste', lat: -24.085278, lon: -46.622500, dhnId: '50228', offsetMinutes: 10, searchNames: ['mongagua', 'mongaguá'], referencePortSlug: 'porto-de-santos' },
  { id: '63', name: 'Itanhaém',                cityName: 'Itanhaém',                slug: 'itanhaem',                  state: 'SP', region: 'sudeste', lat: -24.183333, lon: -46.783333, dhnId: '50228', offsetMinutes: 15, searchNames: ['itanhaem', 'itanhaém'], referencePortSlug: 'porto-de-santos',
    cameras: [
      { title: 'Praia dos Sonhos (Itanhaém) ao Vivo', sourceName: 'YouTube', sourceUrl: 'https://www.youtube.com/live/DvjGg1E-BZ8', videoId: 'DvjGg1E-BZ8' }
    ]
  },
  { id: '64', name: 'Peruíbe',                 cityName: 'Peruíbe',                 slug: 'peruibe',                   state: 'SP', region: 'sudeste', lat: -24.316667, lon: -47.000000, dhnId: '50228', offsetMinutes: 20, searchNames: ['peruibe', 'peruíbe'], referencePortSlug: 'porto-de-santos',
    cameras: [
      { title: 'Peruíbe ao Vivo - Vikings Pub', sourceName: 'Lente Livre - Peruíbe ao Vivo', sourceUrl: 'https://www.youtube.com/live/ageWNRdj4ho', videoId: 'ageWNRdj4ho' }
    ]
  },

  // ── Praias Turísticas ────────────────────────────────────────────────────
  { 
    id: '66', name: 'Copacabana', cityName: 'Copacabana', slug: 'copacabana', state: 'RJ', region: 'sudeste', lat: -22.971177, lon: -43.182543, dhnId: '50140', offsetMinutes: 0, searchNames: ['copacabana'], referencePortSlug: 'rio-de-janeiro-fiscal'
  },
  { id: '67', name: 'Ipanema',              cityName: 'Ipanema',              slug: 'ipanema',              state: 'RJ', region: 'sudeste',  lat: -22.986889, lon: -43.202944, dhnId: '50140', offsetMinutes: 0, searchNames: ['ipanema'],                        referencePortSlug: 'rio-de-janeiro-fiscal' },
  { id: '68', name: 'Búzios',               cityName: 'Búzios',               slug: 'buzios',               state: 'RJ', region: 'sudeste',  lat: -22.746944, lon: -41.881667, dhnId: '50156', offsetMinutes: 0, searchNames: ['buzios', 'búzios', 'armacao dos buzios'], referencePortSlug: 'porto-do-forno' },
  {
    id: '85', name: 'Cabo Frio', cityName: 'Cabo Frio', slug: 'cabo-frio', state: 'RJ', region: 'sudeste', lat: -22.878611, lon: -42.018889, dhnId: '50156', offsetMinutes: 0, searchNames: ['cabo frio', 'praia do forte'], referencePortSlug: 'porto-do-forno',
    cameras: [
      { title: 'Praia do Forte (Cabo Frio) ao Vivo 24h', sourceName: 'Point do Forte', sourceUrl: 'https://www.youtube.com/live/jrleSsjuNqw', videoId: 'jrleSsjuNqw', channelId: 'UCBLHvdpCPy8J1acuXWu82tA' }
    ]
  },
  { id: '69', name: 'Maresias',             cityName: 'Maresias',             slug: 'maresias',             state: 'SP', region: 'sudeste',  lat: -23.790833, lon: -45.566111, dhnId: '50210', offsetMinutes: 0, searchNames: ['maresias'],                       referencePortSlug: 'porto-de-sao-sebastiao' },
  { id: '70', name: 'Porto de Galinhas',    cityName: 'Porto de Galinhas',    slug: 'porto-de-galinhas',    state: 'PE', region: 'nordeste', lat: -8.510556,  lon: -35.003333, dhnId: '30686', offsetMinutes: 0, searchNames: ['porto de galinhas'],              referencePortSlug: 'porto-de-suape' },
  { id: '84', name: 'Muro Alto',            cityName: 'Muro Alto',            slug: 'muro-alto',            state: 'PE', region: 'nordeste', lat: -8.470000,  lon: -35.008000, dhnId: '30686', offsetMinutes: 0, searchNames: ['muro alto', 'praia de muro alto'], referencePortSlug: 'porto-de-suape' },
  { id: '85', name: 'Cupe',                 cityName: 'Cupe',                 slug: 'cupe',                 state: 'PE', region: 'nordeste', lat: -8.489000,  lon: -35.007000, dhnId: '30686', offsetMinutes: 0, searchNames: ['cupe', 'praia do cupe', 'pontal do cupe'], referencePortSlug: 'porto-de-suape' },
  { id: '86', name: 'Maracaípe',            cityName: 'Maracaípe',            slug: 'maracaipe',            state: 'PE', region: 'nordeste', lat: -8.526000,  lon: -35.013000, dhnId: '30686', offsetMinutes: 0, searchNames: ['maracaipe', 'maracaípe', 'praia de maracaipe', 'pontal de maracaipe'], referencePortSlug: 'porto-de-suape' },
  { id: '87', name: 'Serrambi',             cityName: 'Serrambi',             slug: 'serrambi',             state: 'PE', region: 'nordeste', lat: -8.576000,  lon: -35.033000, dhnId: '30686', offsetMinutes: 0, searchNames: ['serrambi', 'ponta de serrambi', 'praia de serrambi'], referencePortSlug: 'porto-de-suape' },
  { id: '88', name: 'Gaibu',                cityName: 'Gaibu',                slug: 'gaibu',                state: 'PE', region: 'nordeste', lat: -8.310000,  lon: -34.957000, dhnId: '30686', offsetMinutes: 0, searchNames: ['gaibu', 'praia de gaibu'],        referencePortSlug: 'porto-de-suape' },
  { id: '89', name: 'Calhetas',             cityName: 'Calhetas',             slug: 'calhetas',             state: 'PE', region: 'nordeste', lat: -8.294000,  lon: -34.955000, dhnId: '30686', offsetMinutes: 0, searchNames: ['calhetas', 'praia de calhetas'],   referencePortSlug: 'porto-de-suape' },
  { id: '90', name: 'Praia do Paiva',       cityName: 'Praia do Paiva',       slug: 'praia-do-paiva',       state: 'PE', region: 'nordeste', lat: -8.240000,  lon: -34.930000, dhnId: '30686', offsetMinutes: 0, searchNames: ['paiva', 'praia do paiva'],         referencePortSlug: 'porto-de-suape' },
  { id: '91', name: 'Farol de Nazaré',      cityName: 'Farol de Nazaré',      slug: 'farol-de-nazare',      state: 'PE', region: 'nordeste', lat: -8.396000,  lon: -34.955000, dhnId: '30686', offsetMinutes: 0, searchNames: ['farol de nazare', 'farol de nazaré', 'vila de nazare', 'nazare suape'], referencePortSlug: 'porto-de-suape' },
  { id: '71', name: 'Boa Viagem',           cityName: 'Boa Viagem',           slug: 'boa-viagem',           state: 'PE', region: 'nordeste', lat: -8.118667,  lon: -34.899444, dhnId: '30645', offsetMinutes: 0, searchNames: ['boa viagem', 'boa viagem recife'],   referencePortSlug: 'porto-do-recife' },
  { id: '72', name: 'Praia do Forte',       cityName: 'Praia do Forte',       slug: 'praia-do-forte',       state: 'BA', region: 'nordeste', lat: -12.581667, lon: -38.001667, dhnId: '40141', offsetMinutes: 0, searchNames: ['praia do forte'],                 referencePortSlug: 'porto-de-salvador' },
  { id: '73', name: 'Morro de São Paulo',   cityName: 'Morro de São Paulo',   slug: 'morro-de-sao-paulo',   state: 'BA', region: 'nordeste', lat: -13.383333, lon: -38.916667, dhnId: '40141', offsetMinutes: 0, searchNames: ['morro de sao paulo', 'morro de são paulo', 'tinharé'], referencePortSlug: 'porto-de-salvador' },
  { id: '74', name: 'Trancoso',             cityName: 'Trancoso',             slug: 'trancoso',             state: 'BA', region: 'nordeste', lat: -16.593056, lon: -39.099444, dhnId: '40145', offsetMinutes: 0, searchNames: ['trancoso'],                       referencePortSlug: 'porto-de-ilheus' },
  { id: '75', name: 'Jericoacoara',         cityName: 'Jericoacoara',         slug: 'jericoacoara',         state: 'CE', region: 'nordeste', lat: -2.795278,  lon: -40.512778, dhnId: '30225', offsetMinutes: 0, searchNames: ['jericoacoara', 'jeri'],           referencePortSlug: 'porto-de-luis-correia' },
  { id: '76', name: 'Praia do Futuro',      cityName: 'Praia do Futuro',      slug: 'praia-do-futuro',      state: 'CE', region: 'nordeste', lat: -3.750000,  lon: -38.470000, dhnId: '30340', offsetMinutes: 0, searchNames: ['praia do futuro', 'praia do futuro fortaleza'], referencePortSlug: 'porto-de-mucuripe-fortaleza' },
  { id: '77', name: 'Ponta Negra',          cityName: 'Ponta Negra',          slug: 'ponta-negra',          state: 'RN', region: 'nordeste', lat: -5.876667,  lon: -35.171944, dhnId: '30462', offsetMinutes: 0, searchNames: ['ponta negra', 'ponta negra natal'], referencePortSlug: 'porto-de-natal' },
  { id: '78', name: 'Pipa',                 cityName: 'Pipa',                 slug: 'pipa',                 state: 'RN', region: 'nordeste', lat: -6.231111,  lon: -35.039167, dhnId: '30462', offsetMinutes: 0, searchNames: ['pipa', 'praia da pipa'],           referencePortSlug: 'porto-de-natal' },
  { id: '79', name: 'Maragogi',             cityName: 'Maragogi',             slug: 'maragogi',             state: 'AL', region: 'nordeste', lat: -9.011944,  lon: -35.222500, dhnId: '30725', offsetMinutes: 0, searchNames: ['maragogi'],                       referencePortSlug: 'porto-de-maceio' },
  { id: '80', name: 'Baía do Sancho',       cityName: 'Baía do Sancho',       slug: 'baia-do-sancho',       state: 'PE', region: 'especial', lat: -3.856667,  lon: -32.491667, dhnId: '30955', utcOffsetMin: -120, offsetMinutes: 0, searchNames: ['baia do sancho', 'baía do sancho', 'fernando de noronha'], referencePortSlug: 'arquipelago-de-fernando-de-noronha' },
  { id: '81', name: 'Balneário Camboriú',   cityName: 'Balneário Camboriú',   slug: 'balneario-camboriu',   state: 'SC', region: 'sul',      lat: -26.990556, lon: -48.635000, dhnId: '60235', offsetMinutes: 0, searchNames: ['balneario camboriu', 'balneário camboriú', 'bc'], referencePortSlug: 'porto-de-itajai' },
  { id: '82', name: 'Bombinhas',            cityName: 'Bombinhas',            slug: 'bombinhas',            state: 'SC', region: 'sul',      lat: -27.137222, lon: -48.483889, dhnId: '60235', offsetMinutes: 0, searchNames: ['bombinhas'],                      referencePortSlug: 'porto-de-itajai' },
  { id: '83', name: 'Joaquina',             cityName: 'Joaquina',             slug: 'joaquina',             state: 'SC', region: 'sul',      lat: -27.629444, lon: -48.441944, dhnId: '60245', offsetMinutes: 0, searchNames: ['joaquina', 'praia da joaquina', 'joaquina florianopolis'], referencePortSlug: 'porto-de-florianopolis',
    cameras: [
      { title: 'Barra da Lagoa (Florianópolis) ao Vivo', sourceName: 'Barra da Lagoa Online', sourceUrl: 'https://www.youtube.com/live/41Lnv1Ws3fw', videoId: '41Lnv1Ws3fw' }
    ]
  },
  { id: '92', name: 'Ilhabela',             cityName: 'Ilhabela',             slug: 'ilhabela',             state: 'SP', region: 'sudeste',  lat: -23.778000, lon: -45.359000, dhnId: '50210', offsetMinutes: 5, searchNames: ['ilhabela', 'praia de castelhanos', 'praia do castelhanos', 'ponta da praia'], referencePortSlug: 'porto-de-sao-sebastiao' },
  { id: '93', name: 'Ubatumirim',           cityName: 'Ubatumirim',           slug: 'ubatumirim',           state: 'SP', region: 'sudeste',  lat: -23.380000, lon: -45.050000, dhnId: '50210', offsetMinutes: 5, searchNames: ['ubatumirim', 'praia de ubatumirim'], referencePortSlug: 'porto-de-sao-sebastiao' },
  { id: '94', name: 'Barra Grande',         cityName: 'Barra Grande (PI)',    slug: 'barra-grande',         state: 'PI', region: 'nordeste', lat: -2.925000,  lon: -41.750000, dhnId: '30225', offsetMinutes: 15, searchNames: ['barra grande', 'barra grande piaui', 'barra grande pipa'], referencePortSlug: 'porto-de-luis-correia' },
  { id: '95', name: 'Praia do Rosa',        cityName: 'Praia do Rosa',        slug: 'praia-do-rosa',        state: 'SC', region: 'sul',      lat: -28.125000, lon: -48.633000, dhnId: '60250', offsetMinutes: 15, searchNames: ['praia do rosa', 'rosa', 'ilha do mel'], referencePortSlug: 'porto-de-imbituba' },

  // ── Novas Praias - Litoral de SP & Nordeste ──────────────────────────────
  // Litoral Norte e Baixada Santista (SP)
  { id: '96',  name: 'Caraguatatuba',            cityName: 'Caraguatatuba',            slug: 'caraguatatuba',            state: 'SP', region: 'sudeste',  lat: -23.622800, lon: -45.412800, dhnId: '50210', offsetMinutes:  0, searchNames: ['caraguatatuba', 'caragua', 'martim de sa', 'cocanha'], referencePortSlug: 'porto-de-sao-sebastiao' },
  { id: '97',  name: 'Juquehy',                  cityName: 'Juquehy',                  slug: 'juquehy',                  state: 'SP', region: 'sudeste',  lat: -23.766700, lon: -45.733300, dhnId: '50210', offsetMinutes:  0, searchNames: ['juquehy', 'juquei', 'praia de juquehy'], referencePortSlug: 'porto-de-sao-sebastiao' },
  { id: '98',  name: 'Praia da Baleia',          cityName: 'Praia da Baleia',          slug: 'praia-da-baleia',          state: 'SP', region: 'sudeste',  lat: -23.777800, lon: -45.666700, dhnId: '50210', offsetMinutes:  0, searchNames: ['praia da baleia', 'baleia'], referencePortSlug: 'porto-de-sao-sebastiao' },
  { id: '99',  name: 'Camburi',                  cityName: 'Camburi',                  slug: 'camburi',                  state: 'SP', region: 'sudeste',  lat: -23.776100, lon: -45.645800, dhnId: '50210', offsetMinutes:  0, searchNames: ['camburi', 'camburizinho', 'praia de camburi'], referencePortSlug: 'porto-de-sao-sebastiao' },
  { id: '100', name: 'Praia do Tombo',           cityName: 'Praia do Tombo',           slug: 'praia-do-tombo',           state: 'SP', region: 'sudeste',  lat: -24.008900, lon: -46.273600, dhnId: '50228', offsetMinutes:  0, searchNames: ['praia do tombo', 'tombo guaruja', 'tombo'], referencePortSlug: 'porto-de-santos' },
  { id: '101', name: 'Itaguaré',                 cityName: 'Itaguaré',                 slug: 'itaguare',                 state: 'SP', region: 'sudeste',  lat: -23.791700, lon: -45.975000, dhnId: '50228', offsetMinutes: 15, searchNames: ['itaguare', 'itaguaré', 'praia de itaguare'], referencePortSlug: 'porto-de-santos' },

  // Bahia (BA)
  { id: '102', name: 'Porto Seguro',             cityName: 'Porto Seguro',             slug: 'porto-seguro',             state: 'BA', region: 'nordeste', lat: -16.443900, lon: -39.064700, dhnId: '40145', offsetMinutes:  0, searchNames: ['porto seguro', 'taperapua', 'muta'], referencePortSlug: 'porto-de-ilheus' },
  { id: '103', name: 'Arraial d\'Ajuda',          cityName: 'Arraial d\'Ajuda',         slug: 'arraial-dajuda',           state: 'BA', region: 'nordeste', lat: -16.493900, lon: -39.072200, dhnId: '40145', offsetMinutes:  0, searchNames: ['arraial dajuda', 'arraial d ajuda', 'mucuge', 'pitinga'], referencePortSlug: 'porto-de-ilheus' },
  { id: '104', name: 'Itacaré',                  cityName: 'Itacaré',                  slug: 'itacare',                  state: 'BA', region: 'nordeste', lat: -14.278900, lon: -38.995800, dhnId: '40145', offsetMinutes:  0, searchNames: ['itacare', 'itacaré', 'tiririca', 'resende', 'itacarezinho'], referencePortSlug: 'porto-de-ilheus' },
  { id: '105', name: 'Taipu de Fora',            cityName: 'Taipu de Fora',            slug: 'taipu-de-fora',            state: 'BA', region: 'nordeste', lat: -13.931700, lon: -38.928600, dhnId: '40145', offsetMinutes:  0, searchNames: ['taipu de fora', 'marau', 'peninsula de marau'], referencePortSlug: 'porto-de-ilheus' },
  { id: '106', name: 'Farol da Barra',           cityName: 'Farol da Barra',           slug: 'farol-da-barra',           state: 'BA', region: 'nordeste', lat: -13.010300, lon: -38.532500, dhnId: '40141', offsetMinutes:  0, searchNames: ['farol da barra', 'barra salvador', 'porto da barra'], referencePortSlug: 'porto-de-salvador' },
  { id: '107', name: 'Itapuã',                   cityName: 'Itapuã',                   slug: 'itapua',                   state: 'BA', region: 'nordeste', lat: -12.954200, lon: -38.361900, dhnId: '40141', offsetMinutes:  0, searchNames: ['itapua', 'itapuã', 'praia de itapua', 'farol de itapua'], referencePortSlug: 'porto-de-salvador' },
  { id: '108', name: 'Guarajuba',                cityName: 'Guarajuba',                slug: 'guarajuba',                state: 'BA', region: 'nordeste', lat: -12.651700, lon: -38.070800, dhnId: '40141', offsetMinutes:  0, searchNames: ['guarajuba', 'praia de guarajuba', 'camacari'], referencePortSlug: 'porto-de-salvador' },
  { id: '109', name: 'Ilha de Boipeba',          cityName: 'Ilha de Boipeba',          slug: 'ilha-de-boipeba',          state: 'BA', region: 'nordeste', lat: -13.585800, lon: -38.921400, dhnId: '40141', offsetMinutes:  0, searchNames: ['boipeba', 'ilha de boipeba', 'morere', 'cueira'], referencePortSlug: 'porto-de-salvador' },

  // Pernambuco (PE)
  { id: '110', name: 'Praia dos Carneiros',      cityName: 'Praia dos Carneiros',      slug: 'praia-dos-carneiros',      state: 'PE', region: 'nordeste', lat: -8.706100,  lon: -35.080300, dhnId: '30686', offsetMinutes:  0, searchNames: ['carneiros', 'praia dos carneiros', 'tamandare carneiros'], referencePortSlug: 'porto-de-suape' },
  { id: '111', name: 'Tamandaré',                cityName: 'Tamandaré',                slug: 'tamandare',                state: 'PE', region: 'nordeste', lat: -8.759700,  lon: -35.094400, dhnId: '30686', offsetMinutes:  0, searchNames: ['tamandare', 'tamandaré', 'praia de tamandare'], referencePortSlug: 'porto-de-suape' },

  // Alagoas (AL)
  { id: '112', name: 'Praia do Francês',         cityName: 'Praia do Francês',         slug: 'praia-do-frances',         state: 'AL', region: 'nordeste', lat: -9.768600,  lon: -35.839400, dhnId: '30725', offsetMinutes:  0, searchNames: ['praia do frances', 'praia do francês', 'frances alagoas'], referencePortSlug: 'porto-de-maceio' },
  { id: '113', name: 'Barra de São Miguel',      cityName: 'Barra de São Miguel',      slug: 'barra-de-sao-miguel',      state: 'AL', region: 'nordeste', lat: -9.838900,  lon: -35.905600, dhnId: '30725', offsetMinutes:  0, searchNames: ['barra de sao miguel', 'barra de são miguel'], referencePortSlug: 'porto-de-maceio' },
  { id: '114', name: 'Praia do Gunga',           cityName: 'Praia do Gunga',           slug: 'praia-do-gunga',           state: 'AL', region: 'nordeste', lat: -9.866700,  lon: -35.904200, dhnId: '30725', offsetMinutes:  0, searchNames: ['gunga', 'praia do gunga', 'roteiro'], referencePortSlug: 'porto-de-maceio' },
  { id: '115', name: 'São Miguel dos Milagres',  cityName: 'São Miguel dos Milagres',  slug: 'sao-miguel-dos-milagres',  state: 'AL', region: 'nordeste', lat: -9.268100,  lon: -35.372500, dhnId: '30725', offsetMinutes:  0, searchNames: ['sao miguel dos milagres', 'milagres', 'praia do toque'], referencePortSlug: 'porto-de-maceio' },
  { id: '116', name: 'Praia do Patacho',         cityName: 'Praia do Patacho',         slug: 'praia-do-patacho',         state: 'AL', region: 'nordeste', lat: -9.200800,  lon: -35.321700, dhnId: '30725', offsetMinutes:  0, searchNames: ['patacho', 'praia do patacho', 'porto de pedras'], referencePortSlug: 'porto-de-maceio' },

  // Rio Grande do Norte (RN)
  { id: '117', name: 'Genipabu',                 cityName: 'Genipabu',                 slug: 'genipabu',                 state: 'RN', region: 'nordeste', lat: -5.698300,  lon: -35.201700, dhnId: '30462', offsetMinutes:  0, searchNames: ['genipabu', 'jenipabu', 'dunas de genipabu'], referencePortSlug: 'porto-de-natal' },
  { id: '118', name: 'Maracajaú',                cityName: 'Maracajaú',                slug: 'maracajau',                state: 'RN', region: 'nordeste', lat: -5.416700,  lon: -35.312500, dhnId: '30462', offsetMinutes:  0, searchNames: ['maracajau', 'maracajaú', 'parrachos de maracajau'], referencePortSlug: 'porto-de-natal' },

  // Ceará (CE)
  { id: '119', name: 'Cumbuco',                  cityName: 'Cumbuco',                  slug: 'cumbuco',                  state: 'CE', region: 'nordeste', lat: -3.626400,  lon: -38.728900, dhnId: '30337', offsetMinutes:  0, searchNames: ['cumbuco', 'praia do cumbuco', 'caucaia'], referencePortSlug: 'terminal-portuario-do-pecem' },

  // Sergipe (SE)
  { id: '120', name: 'Praia de Atalaia',         cityName: 'Praia de Atalaia',         slug: 'praia-de-atalaia',         state: 'SE', region: 'nordeste', lat: -10.985600, lon: -37.050800, dhnId: '30825', offsetMinutes:  0, searchNames: ['atalaia', 'praia de atalaia', 'atalaia aracaju'], referencePortSlug: 'capitania-dos-portos-de-sergipe' },

  // ── Região Sul ────────────────────────────────────────────────────────────
  { id: '47', name: 'Barra de Paranaguá - Canal SE',            cityName: 'Paranaguá (Barra SE)',     slug: 'barra-de-paranagua-sueste',            state: 'PR',  region: 'sul',      lat: -25.540000, lon: -48.295000, dhnId: '60130' },
  { id: '48', name: 'Porto de Paranaguá',                       cityName: 'Paranaguá',                slug: 'porto-de-paranagua',                   state: 'PR',  region: 'sul',      lat: -25.501667, lon: -48.531667, dhnId: '60132' },
  { id: '49', name: 'Barra de Paranaguá - Canal da Galheta',    cityName: 'Paranaguá (Galheta)',      slug: 'barra-de-paranagua-galheta',           state: 'PR',  region: 'sul',      lat: -25.567083, lon: -48.316083, dhnId: '60135' },
  { id: '50', name: 'Terminal Portuário da Ponta do Félix',     cityName: 'Antonina',                 slug: 'terminal-portuario-da-ponta-do-felix', state: 'PR',  region: 'sul',      lat: -25.455000, lon: -48.678333, dhnId: '60139' },
  { id: '51', name: 'Porto de São Francisco do Sul',            cityName: 'São Francisco do Sul',     slug: 'porto-de-sao-francisco-do-sul',        state: 'SC',  region: 'sul',      lat: -26.244528, lon: -48.640861, dhnId: '60225' },
  { id: '52', name: 'Porto de Itajaí',                          cityName: 'Itajaí',                   slug: 'porto-de-itajai',                      state: 'SC',  region: 'sul',      lat: -26.906667, lon: -48.649167, dhnId: '60235' },
  { id: '53', name: 'Porto de Florianópolis',                   cityName: 'Florianópolis',            slug: 'porto-de-florianopolis',               state: 'SC',  region: 'sul',      lat: -27.587778, lon: -48.556944, dhnId: '60245' },
  { id: '54', name: 'Porto de Imbituba',                        cityName: 'Imbituba',                 slug: 'porto-de-imbituba',                    state: 'SC',  region: 'sul',      lat: -28.233333, lon: -48.650000, dhnId: '60250' },
  { id: '55', name: 'Porto do Rio Grande',                      cityName: 'Rio Grande',               slug: 'porto-do-rio-grande',                  state: 'RS',  region: 'sul',      lat: -32.138611, lon: -52.103611, dhnId: '60380' },

  // ── Especial (Antártida, ilhas oceânicas) ──────────────────────────────────
  { id: '36', name: 'Ilha da Trindade',                          cityName: 'Ilha da Trindade',         slug: 'ilha-da-trindade',                     state: 'ES',  region: 'especial', lat: -20.508333, lon: -29.310000, dhnId: '40263', utcOffsetMin: -120 },
  { id: '56', name: 'Base Comandante Ferraz (Antártida)',        cityName: 'Base Ferraz (Antártida)',  slug: 'base-comandante-ferraz',               state: 'ANT', region: 'especial', lat: -62.085000, lon: -58.395000, dhnId: '60900', utcOffsetMin: -240 },

];

export function getPortBySlug(slug: string): Port | undefined {
  return PORTS.find(port => port.slug === slug);
}

/**
 * Local "derivado": não tem marégrafo próprio e usa a curva de maré de outro
 * porto (referencePortSlug), com defasagem opcional (offsetMinutes).
 * É ESTIMADO enquanto não houver offsetSource. A Marinha publica previsão só
 * para portos/estações, não para praias.
 */
export function isEstimatedLocation(port: Port): boolean {
  return Boolean(port.referencePortSlug) && !port.offsetSource;
}

export function getReferencePort(port: Port): Port | undefined {
  return port.referencePortSlug ? getPortBySlug(port.referencePortSlug) : undefined;
}

export function getAllSlugs(): string[] {
  return PORTS.map(port => port.slug);
}

export function getPortsByRegion(region: Port['region']): Port[] {
  return PORTS.filter(port => port.region === region);
}

export function getNearbySlugs(port: Port, limit: number = 4): Port[] {
  const others = PORTS.filter(p => p.id !== port.id);

  const withDist = others.map(p => ({
    port: p,
    dist: Math.sqrt(Math.pow(p.lat - port.lat, 2) + Math.pow(p.lon - port.lon, 2)),
    isBeach: p.offsetMinutes !== undefined,
  }));

  withDist.sort((a, b) => {
    if (a.isBeach && !b.isBeach) return -1;
    if (!a.isBeach && b.isBeach) return 1;
    return a.dist - b.dist;
  });

  return withDist.slice(0, limit).map(x => x.port);
}

export interface Region {
  id: Port['region'];
  name: string;
}

export function getAllRegions(): Region[] {
  return [
    { id: 'norte',    name: 'Região Norte'    },
    { id: 'nordeste', name: 'Região Nordeste' },
    { id: 'sudeste',  name: 'Região Sudeste'  },
    { id: 'sul',      name: 'Região Sul'      },
    { id: 'especial', name: 'Especial (Antártida, ilhas oceânicas)' },
  ];
}

export interface PortoProximo {
  nome: string;
  slug: string;
  distanciaKm: number;
  estado: string;
}

export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function getNearestPort(lat: number, lon: number): Port {
  let nearest = PORTS[0];
  let minDist = Infinity;
  for (const port of PORTS) {
    const d = haversineDistance(lat, lon, port.lat, port.lon);
    if (d < minDist) { minDist = d; nearest = port; }
  }
  return nearest;
}

export function getPortosProximos(portoSlug: string, limit: number = 4): PortoProximo[] {
  const currentPort = getPortBySlug(portoSlug);
  if (!currentPort) return [];

  const others = PORTS.filter(p => p.id !== currentPort.id);

  const withDist = others.map(p => ({
    nome: p.cityName || p.name,
    slug: p.slug,
    estado: p.state,
    distanciaKm: Math.round(haversineDistance(currentPort.lat, currentPort.lon, p.lat, p.lon)),
  }));

  withDist.sort((a, b) => a.distanciaKm - b.distanciaKm);

  return withDist.slice(0, limit);
}
