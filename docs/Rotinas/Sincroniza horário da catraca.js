// Essa é uma rotina do tipo Schedule — cron: 0 0 9,15,23 * * *  |  Timeout: 120 s
// Acerta o relógio das catracas Control iD com o horário do servidor (fuso America/Sao_Paulo).
//
// context.hardware.customCommand só aceita comandos de objetos (load/create/modify/destroy),
// então aqui o login e o set_system_time vão direto na catraca, resolvendo host e credenciais
// com as mesmas regras/padrões da API (EQPConfig → EQPEnderecoIp; admin/admin).
// Equipamento via addon (EQPUsaAddon) não é alcançável por HTTP direto e é pulado.
// Uma catraca com falha não impede as demais; a rotina só falha se nenhuma for acertada.

const FUSO = 'America/Sao_Paulo';

// Hora "de parede" no fuso da instituição — o servidor pode estar em UTC.
function agoraNoFuso() {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: FUSO,
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .filter((p) => p.type !== 'literal')
      .map((p) => [p.type, Number(p.value)]),
  );
  return {
    day: partes.day,
    month: partes.month,
    year: partes.year,
    hour: partes.hour,
    minute: partes.minute,
    second: partes.second,
  };
}

// Mesma regra do controlid.factory: host pode vir com protocolo e/ou porta.
function baseUrl(hostBruto, porta) {
  let host = String(hostBruto).trim();
  let protocolo = 'http';
  if (host.includes('://')) [protocolo, host] = host.split('://');
  return host.includes(':') ? `${protocolo}://${host}` : `${protocolo}://${host}:${porta || 80}`;
}

// Mesma regra do hostsControlId: host, ip_entry, ip_exit e EQPEnderecoIp, sem repetir
// (entrada e saída podem ser equipamentos físicos distintos — os dois precisam de relógio certo).
function hostsDoEquipamento(dev, config) {
  const vistos = new Set();
  return [config.host, config.ip_entry, config.ip_exit, dev.EQPEnderecoIp]
    .map((h) => String(h ?? '').trim())
    .filter((h) => {
      const chave = h.toLowerCase();
      if (!chave || vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    });
}

const equipamentos = await context.db.EQPEquipamento.findMany({
  where: { EQPAtivo: true, EQPMarca: 'ControlID' },
});

if (!equipamentos.length) {
  console.warn('Nenhuma catraca Control iD ativa.');
  return { ignorado: 'sem equipamentos' };
}

const resultados = [];

for (const dev of equipamentos) {
  const config = dev.EQPConfig ?? {};

  if (dev.EQPUsaAddon) {
    console.warn(`Equipamento ${dev.EQPCodigo}: usa addon — pulado.`);
    resultados.push({ EQPCodigo: dev.EQPCodigo, ok: false, error: 'usa addon' });
    continue;
  }
  const hosts = hostsDoEquipamento(dev, config);
  if (!hosts.length) {
    console.warn(`Equipamento ${dev.EQPCodigo}: sem host/IP cadastrado — pulado.`);
    resultados.push({ EQPCodigo: dev.EQPCodigo, ok: false, error: 'sem host' });
    continue;
  }

  // Mesmos padrões do controlid.factory quando o EQPConfig não traz credenciais.
  const usuario = config.user ?? 'admin';
  const senha = config.pass ?? 'admin';

  for (const host of hosts) {
    const api = axios.create({
      baseURL: baseUrl(host, config.port),
      timeout: 15000,
      headers: { 'Content-Type': 'application/json' },
    });

    try {
      const { data: login } = await api.post('/login.fcgi', { login: usuario, password: senha });
      if (!login?.session) throw new Error('login sem sessão');

      // Calculado depois do login para não embutir a latência dele no horário enviado.
      const horario = agoraNoFuso();
      await api.post(`/set_system_time.fcgi?session=${login.session}`, horario);

      // Não deixa sessão aberta na catraca (falha aqui não invalida o acerto).
      await api.post(`/logout.fcgi?session=${login.session}`).catch(() => {});

      console.log(`Equipamento ${dev.EQPCodigo} (${dev.EQPDescricao ?? '-'}) @ ${host}: horário ajustado`, JSON.stringify(horario));
      resultados.push({ EQPCodigo: dev.EQPCodigo, host, ok: true, horario });
    } catch (e) {
      const msg = e?.response?.data ? JSON.stringify(e.response.data) : e?.message ?? String(e);
      console.error(`Equipamento ${dev.EQPCodigo} @ ${host}: falha ao ajustar horário — ${msg}`);
      resultados.push({ EQPCodigo: dev.EQPCodigo, host, ok: false, error: msg });
    }
  }
}

const ok = resultados.filter((r) => r.ok).length;
console.info(`Horário ajustado em ${ok} de ${resultados.length} host(s).`);

if (!ok) throw new Error('Nenhuma catraca teve o horário ajustado.');

return { fuso: FUSO, ajustados: ok, total: resultados.length, resultados };
