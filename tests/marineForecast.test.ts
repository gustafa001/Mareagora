import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyForecast,
  buildHourlyForDate,
  hasWaveData,
  diaLongo,
  classeOnda,
  classeVento,
} from '../lib/seo/marineForecast';
import { forecastSummary } from '../components/MarineForecastPage';

// Dois dias de dados horários, como a Open-Meteo devolve (hora de São Paulo).
function serie() {
  const time: string[] = [];
  for (const d of ['2026-12-18', '2026-12-19']) {
    for (let h = 0; h < 24; h++) time.push(`${d}T${String(h).padStart(2, '0')}:00`);
  }
  const n = time.length;
  return {
    marine: {
      time,
      wave_height: time.map((_, i) => (i < 24 ? 0.8 + (i % 3) * 0.1 : 1.6)),
      wave_period: Array(n).fill(9),
      // 350° e 10° alternados: a média tem que dar N, não S.
      wave_direction: time.map((_, i) => (i % 2 ? 350 : 10)),
    },
    wind: {
      time,
      windspeed_10m: time.map((_, i) => (i < 24 ? 10 + (i % 6) : 30)),
      winddirection_10m: Array(n).fill(45),
      windgusts_10m: time.map((_, i) => (i < 24 ? 20 : 45)),
    },
  };
}

test('agrupa a previsão por dia', () => {
  const { marine, wind } = serie();
  const dias = buildDailyForecast(marine, wind);
  assert.equal(dias.length, 2);
  assert.deepEqual(
    { min: dias[0].waveMin, max: dias[0].waveMax, dir: dias[0].waveDir, ventoMax: dias[0].windMax, rajada: dias[0].gustMax },
    { min: 0.8, max: 1, dir: 'N', ventoMax: 15, rajada: 20 }
  );
  assert.equal(dias[1].waveMax, 1.6);
  assert.equal(dias[1].windDir, 'NE');
});

test('horas de 3 em 3 do dia', () => {
  const { marine, wind } = serie();
  const horas = buildHourlyForDate(marine, wind, '2026-12-18');
  assert.deepEqual(horas.map((h) => h.hora), ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00']);
});

test('local sem dado de onda (rio/estuário) é detectado', () => {
  const { marine, wind } = serie();
  const semOnda = { ...marine, wave_height: marine.wave_height.map(() => null as unknown as number) };
  assert.equal(hasWaveData(buildDailyForecast(semOnda, wind)), false);
  assert.equal(hasWaveData(buildDailyForecast(marine, wind)), true);
});

test('texto e FAQ citam o dia de mar maior e o mais calmo', () => {
  const { marine, wind } = serie();
  const dias = buildDailyForecast(marine, wind);
  const ondas = forecastSummary('ondas', 'Guarujá', dias);
  assert.match(ondas.text, /Hoje, sexta-feira \(18\/12\), as ondas em Guarujá ficam entre 0,8 m e 1,0 m/);
  assert.match(ondas.text, /maior no sábado \(19\/12\), com até 1,6 m/);
  assert.equal(ondas.faq.length, 3);
  const vento = forecastSummary('vento', 'Guarujá', dias);
  assert.match(vento.text, /rajadas de até 20 km\/h/);
  assert.match(vento.text, /mais ventoso deve ser sábado \(19\/12\)/);
});

test('extremo da semana no próprio dia vira "hoje"', () => {
  const { marine, wind } = serie();
  // Inverte: o dia 1 (hoje) passa a ter o maior mar e o vento mais forte.
  const m = { ...marine, wave_height: marine.wave_height.map((_, i) => (i < 24 ? 2 : 0.5)) };
  const w = { ...wind, windspeed_10m: wind.windspeed_10m.map((_, i) => (i < 24 ? 30 : 10)) };
  const dias = buildDailyForecast(m, w);
  const ondas = forecastSummary('ondas', 'Guarujá', dias);
  assert.match(ondas.text, /o mar fica maior hoje, com até 2,0 m, e mais calmo no sábado \(19\/12\)/);
  assert.match(ondas.faq[1].answer, /o maior swell da semana é hoje/);
  const vento = forecastSummary('vento', 'Guarujá', dias);
  assert.match(vento.text, /mais ventoso deve ser hoje \(até 30 km\/h\)/);
});

test('rótulos', () => {
  assert.equal(diaLongo('2026-12-19'), 'sábado (19/12)');
  assert.equal(diaLongo('2026-12-21'), 'segunda-feira (21/12)');
  assert.equal(classeOnda(0.3), 'mar calmo');
  assert.equal(classeOnda(null), 'sem dados');
  assert.equal(classeVento(25), 'brisa moderada');
});
