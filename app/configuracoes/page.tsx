'use client';

/**
 * ============================================================================
 * TELA: CONFIGURAÇÕES E FROTA DO MOTORISTA (SOMENTE VISUALIZAÇÃO)
 * Localização no VS Code: caminhoneiro/app/configuracoes/page.tsx
 * Tecnologias: Next.js (React / TypeScript), API Express, MongoDB Atlas
 * Descrição: Exibe os dados do favorecido (Nome, CPF, Data de Nascimento) e
 *            as placas com PIX apenas para visualização, evitando qualquer
 *            sobrescrita acidental de placas no banco de dados.
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '../components/Navbar';

interface VeiculoFrota {
  placa: string;
  chavePix: string;
}

interface MotoristaSessao {
  _id?: string;
  id?: string;
  nome: string;
  cpf?: string;
  dataNascimento?: string;
  placa?: string;
  placas?: string[];
  veiculos?: VeiculoFrota[];
  pix?: string;
  whatsapp?: string;
}

/**
 * Formata datas vindas do banco (ISO, AAAA-MM-DD, serial do Excel ou DD/MM/AAAA) para DD/MM/AAAA
 */
function formatarDataNascimentoBR(valor?: any): string {
  if (!valor) return '';
  const str = String(valor).trim();
  if (!str || str === '-' || str === 'undefined' || str === 'null') return '';

  // Serial numérico do Excel/Sheets
  if (/^\d{4,6}$/.test(str)) {
    const numSerial = Number(str);
    if (numSerial > 1000 && numSerial < 100000) {
      const utcDays = Math.floor(numSerial - 25569);
      const dateInfo = new Date(utcDays * 86400 * 1000);
      const dia = String(dateInfo.getUTCDate()).padStart(2, '0');
      const mes = String(dateInfo.getUTCMonth() + 1).padStart(2, '0');
      const ano = dateInfo.getUTCFullYear();
      return `${dia}/${mes}/${ano}`;
    }
  }

  // Formato AAAA-MM-DD ou ISO com horário
  if (str.includes('-')) {
    const apenasData = str.split('T')[0];
    const partes = apenasData.split('-');
    if (partes.length === 3 && partes[0].length === 4) {
      return `${partes[2].padStart(2, '0')}/${partes[1].padStart(2, '0')}/${partes[0]}`;
    }
  }

  // 8 dígitos sem barras (DDMMAAAA)
  if (/^\d{8}$/.test(str)) {
    return `${str.slice(0, 2)}/${str.slice(2, 4)}/${str.slice(4, 8)}`;
  }

  return str;
}

/**
 * Monta a lista de veículos com a respectiva chave PIX sem perder placas
 */
function extrairVeiculosComPix(
  motoristaBanco: any,
  objSessao: MotoristaSessao,
  pixPadrao: string
): VeiculoFrota[] {
  const mapaPlacas = new Map<string, string>();

  // 1. Lê veículos detalhados do banco
  if (Array.isArray(motoristaBanco?.veiculos) && motoristaBanco.veiculos.length > 0) {
    motoristaBanco.veiculos.forEach((v: any) => {
      const placaLimpa = String(v?.placa || '').trim().toUpperCase();
      if (!placaLimpa) return;
      const chave = String(v?.chavePix || v?.pix || pixPadrao || '').trim();
      mapaPlacas.set(placaLimpa, chave);
    });
  }

  // 2. Lê array de placas ou placa única do banco
  const placasBanco =
    Array.isArray(motoristaBanco?.placas) && motoristaBanco.placas.length > 0
      ? motoristaBanco.placas
      : motoristaBanco?.placa
      ? [motoristaBanco.placa]
      : [];

  placasBanco.forEach((p: any) => {
    const placaLimpa = String(p || '').trim().toUpperCase();
    if (!placaLimpa) return;
    if (!mapaPlacas.has(placaLimpa)) {
      mapaPlacas.set(placaLimpa, String(pixPadrao || '').trim());
    }
  });

  // 3. Fallback seguro da sessão caso o banco ainda não retorne placas
  if (mapaPlacas.size === 0) {
    const placasSessao =
      Array.isArray(objSessao?.placas) && objSessao.placas.length > 0
        ? objSessao.placas
        : objSessao?.placa
        ? [objSessao.placa]
        : [];

    placasSessao.forEach((p: any) => {
      const placaLimpa = String(p || '').trim().toUpperCase();
      if (!placaLimpa) return;
      mapaPlacas.set(placaLimpa, String(pixPadrao || '').trim());
    });
  }

  return Array.from(mapaPlacas.entries()).map(([placa, chavePix]) => ({
    placa,
    chavePix,
  }));
}

export default function ConfiguracoesMotoristaPage() {
  const router = useRouter();

  // Estados da sessão e dados cadastrais do favorecido (somente visualização)
  const [motoristaLogado, setMotoristaLogado] = useState<MotoristaSessao | null>(null);
  const [nomeFavorecido, setNomeFavorecido] = useState<string>('');
  const [cpfFavorecido, setCpfFavorecido] = useState<string>('');
  const [dataNascimento, setDataNascimento] = useState<string>('');
  const [pixGeral, setPixGeral] = useState<string>('');
  const [veiculosFrota, setVeiculosFrota] = useState<VeiculoFrota[]>([]);

  // Estados do Modal para adição de novos veículos
  const [mostrarModal, setMostrarModal] = useState(false);
  const [novaPlacaInput, setNovaPlacaInput] = useState('');
  const [pixInput, setPixInput] = useState('');
  const [contatoInput, setContatoInput] = useState('');

  // Estados de controle de carregamento e mensagens
  const [carregando, setCarregando] = useState(false);
  const [carregandoBanco, setCarregandoBanco] = useState(true);
  const [mensagemStatus, setMensagemStatus] = useState('');

  // URL base da API backend
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  // Verifica se algum dado obrigatório está faltando no cadastro
  const camposFaltantes: string[] = [];
  if (!nomeFavorecido.trim()) {
    camposFaltantes.push('Nome do Favorecido');
  }
  if (!dataNascimento.trim() || dataNascimento.trim().length < 10) {
    camposFaltantes.push('Data de Nascimento');
  }
  const possuiPendenciaObrigatoria = camposFaltantes.length > 0;

  // 1. Busca os dados reais do favorecido e da frota no banco ao abrir a tela (apenas leitura)
  const carregarDadosDoBanco = useCallback(async () => {
    const dadosSalvos =
      localStorage.getItem('motorista') ||
      localStorage.getItem('usuario') ||
      localStorage.getItem('user');

    if (!dadosSalvos) {
      router.push('/');
      return;
    }

    try {
      const objSessao: MotoristaSessao = JSON.parse(dadosSalvos);
      setMotoristaLogado(objSessao);
      setNomeFavorecido(objSessao.nome || '');
      setCpfFavorecido(objSessao.cpf || '');
      setDataNascimento(formatarDataNascimentoBR(objSessao.dataNascimento));
      setPixGeral(objSessao.pix || '');

      const baseUrl = apiUrl.replace(/\/$/, '');
      const resposta = await fetch(`${baseUrl}/caminhoneiros`);
      const dadosApi = await resposta.json();

      if (resposta.ok && dadosApi.sucesso && Array.isArray(dadosApi.dados)) {
        const cpfSessaoLimpo = String(objSessao.cpf || '').replace(/\D/g, '');
        const motoristaBanco = dadosApi.dados.find(
          (c: any) => String(c.cpf || '').replace(/\D/g, '') === cpfSessaoLimpo
        );

        if (motoristaBanco) {
          const pixBanco = String(motoristaBanco.pix || objSessao.pix || '').trim();
          const dataNascBanco = formatarDataNascimentoBR(
            motoristaBanco.dataNascimento || motoristaBanco.nascimento || objSessao.dataNascimento
          );
          const nomeBanco = String(motoristaBanco.nome || objSessao.nome || '').trim();
          const frotaBanco = extrairVeiculosComPix(motoristaBanco, objSessao, pixBanco);

          setNomeFavorecido(nomeBanco);
          setCpfFavorecido(String(motoristaBanco.cpf || objSessao.cpf || ''));
          setDataNascimento(dataNascBanco);
          setPixGeral(pixBanco);
          setVeiculosFrota(frotaBanco);

          const motoristaAtualizado: MotoristaSessao = {
            ...objSessao,
            _id: motoristaBanco._id || objSessao._id,
            nome: nomeBanco || objSessao.nome,
            cpf: motoristaBanco.cpf || objSessao.cpf,
            dataNascimento: dataNascBanco,
            placas: frotaBanco.map((v) => v.placa),
            veiculos: frotaBanco,
            pix: pixBanco,
          };

          setMotoristaLogado(motoristaAtualizado);
          localStorage.setItem('motorista', JSON.stringify(motoristaAtualizado));
        } else {
          const frotaFallback = extrairVeiculosComPix(null, objSessao, objSessao.pix || '');
          setVeiculosFrota(frotaFallback);
        }
      }
    } catch (erro) {
      console.error('⚠️ Erro ao consultar o banco de dados:', erro);
    } finally {
      setCarregandoBanco(false);
    }
  }, [router, apiUrl]);

  useEffect(() => {
    carregarDadosDoBanco();
  }, [carregarDadosDoBanco]);

  // 2. Envia uma nova placa para ser gravada sem alterar as existentes
  const handleCadastrarNovaPlaca = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!novaPlacaInput.trim()) {
      setMensagemStatus('⚠️ Por favor, informe a placa do veículo.');
      return;
    }

    setCarregando(true);
    setMensagemStatus('⏳ A registar nova placa no banco de dados...');

    try {
      const baseUrl = apiUrl.replace(/\/$/, '');
      const placaUpper = novaPlacaInput.trim().toUpperCase();
      const resposta = await fetch(`${baseUrl}/caminhoneiros/adicionar-placa`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cpf: cpfFavorecido || motoristaLogado?.cpf,
          novaPlaca: placaUpper,
          pix: pixInput.trim(),
          contato: contatoInput.trim(),
        }),
      });

      const textoResposta = await resposta.text();
      if (textoResposta.trim().startsWith('<')) {
        throw new Error('A rota do servidor (/caminhoneiros/adicionar-placa) não foi encontrada.');
      }

      const resultado = JSON.parse(textoResposta);

      if (resposta.ok && resultado.sucesso) {
        const placasAtualizadas: string[] =
          resultado.placas || [...veiculosFrota.map((v) => v.placa), placaUpper];

        const frotaAtualizada: VeiculoFrota[] = placasAtualizadas.map((p) => {
          const placaLimpa = String(p).trim().toUpperCase();
          const existente = veiculosFrota.find((item) => item.placa === placaLimpa);
          if (placaLimpa === placaUpper) {
            return {
              placa: placaLimpa,
              chavePix: pixInput.trim() || existente?.chavePix || pixGeral,
            };
          }
          return existente || { placa: placaLimpa, chavePix: pixGeral };
        });

        setVeiculosFrota(frotaAtualizada);

        const motoristaAtualizado: MotoristaSessao = {
          ...motoristaLogado,
          nome: nomeFavorecido || motoristaLogado?.nome || 'Motorista',
          placas: frotaAtualizada.map((v) => v.placa),
          veiculos: frotaAtualizada,
          pix: pixInput.trim() || pixGeral,
        };

        localStorage.setItem('motorista', JSON.stringify(motoristaAtualizado));
        setMotoristaLogado(motoristaAtualizado);

        setMensagemStatus(`✅ Placa ${placaUpper} gravada com sucesso!`);
        setNovaPlacaInput('');
        setPixInput('');
        setContatoInput('');
        setMostrarModal(false);
      } else {
        setMensagemStatus(`❌ ${resultado.mensagem || 'Erro ao registar a placa.'}`);
      }
    } catch (erro: any) {
      if (erro.message === 'Failed to fetch') {
        setMensagemStatus(`❌ Não foi possível conectar ao servidor (${apiUrl}). Verifique sua conexão.`);
      } else {
        setMensagemStatus(`❌ ${erro.message || 'Erro de ligação ao servidor.'}`);
      }
    } finally {
      setCarregando(false);
    }
  };

  if (carregandoBanco) {
    return (
      <div style={estilos.carregandoContainer}>
        <p>⏳ A carregar dados do favorecido e veículos registados...</p>
      </div>
    );
  }

  if (!motoristaLogado) return null;

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f8fafc', color: '#0f172a', overflowX: 'hidden' }}>
      <style jsx global>{`
        .area-conteudo-config {
          padding: 1.25rem 1.5rem;
          box-sizing: border-box;
          transition: margin-left 0.2s ease, width 0.2s ease;
        }

        @media (min-width: 769px) {
          .area-conteudo-config {
            margin-left: 260px !important;
            width: calc(100% - 260px) !important;
            max-width: calc(100% - 260px) !important;
          }
        }

        @media (max-width: 768px) {
          .area-conteudo-config {
            margin-left: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 1rem !important;
          }
        }
      `}</style>

      <Navbar />

      <main className="area-conteudo-config">
        <header style={estilos.headerFlex}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
              ⚙️ Configurações & Frota
            </h1>
            <p style={{ color: '#475569', margin: '0.25rem 0 0 0', fontSize: '0.85rem', fontWeight: '500' }}>
              Favorecido: <strong>{nomeFavorecido || 'Não informado'}</strong> &nbsp;|&nbsp; CPF:{' '}
              <strong>{cpfFavorecido || 'Não informado'}</strong>
            </p>
          </div>

          <button onClick={() => setMostrarModal(true)} style={estilos.botaoAdicionar}>
            ➕ Cadastrar Nova Placa
          </button>
        </header>

        {/* ALERTA DE CAMPOS OBRIGATÓRIOS FALTANDO NO CADASTRO */}
        {possuiPendenciaObrigatoria && (
          <div style={estilos.alertaObrigatorio}>
            <div>
              <strong style={{ display: 'block', fontSize: '0.92rem', color: '#991b1b' }}>
                🚨 Atenção: Cadastro Obrigatório Incompleto
              </strong>
              <span style={{ fontSize: '0.82rem', color: '#7f1d1d' }}>
                Está faltando o preenchimento obrigatório de: <strong>{camposFaltantes.join(' e ')}</strong>.
                Solicite a atualização à equipe interna.
              </span>
            </div>
          </div>
        )}

        {/* MENSAGEM DE STATUS DE AÇÃO */}
        {mensagemStatus && (
          <div
            style={{
              marginBottom: '1.25rem',
              padding: '0.85rem',
              borderRadius: '10px',
              fontSize: '0.85rem',
              fontWeight: '700',
              textAlign: 'center',
              backgroundColor:
                mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#fef2f2' : '#f0fdf4',
              color:
                mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#991b1b' : '#166534',
              border: '1px solid',
              borderColor:
                mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#fecaca' : '#bbf7d0',
            }}
          >
            {mensagemStatus}
          </div>
        )}

        {/* SEÇÃO 1: DADOS DO FAVORECIDO (SOMENTE VISUALIZAÇÃO) */}
        <section style={{ ...estilos.cardBoxSecao, marginBottom: '1.25rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '1rem',
              borderBottom: '1px solid #e2e8f0',
              paddingBottom: '0.75rem',
            }}
          >
            <h2 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
              👤 Dados do Favorecido (Titular da Conta)
            </h2>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '600' }}>
              🔒 Somente visualização. Para alterar, contate a equipe interna.
            </span>
          </div>

          <div style={estilos.gridDadosFavorecido}>
            <div>
              <label style={estilos.label}>
                Nome do Favorecido *{' '}
                {!nomeFavorecido.trim() && (
                  <span style={{ color: '#dc2626', fontWeight: '800' }}>(Obrigatório - Pendente)</span>
                )}
              </label>
              <input
                type="text"
                value={nomeFavorecido || 'Não informado'}
                readOnly
                disabled
                aria-readonly="true"
                style={{
                  ...estilos.inputSomenteLeitura,
                  borderColor: !nomeFavorecido.trim() ? '#dc2626' : '#cbd5e1',
                  backgroundColor: !nomeFavorecido.trim() ? '#fef2f2' : '#f1f5f9',
                  color: !nomeFavorecido.trim() ? '#991b1b' : '#1e293b',
                }}
              />
            </div>

            <div>
              <label style={estilos.label}>CPF do Favorecido</label>
              <input
                type="text"
                value={cpfFavorecido || 'Não informado'}
                readOnly
                disabled
                aria-readonly="true"
                style={estilos.inputSomenteLeitura}
              />
            </div>

            <div>
              <label style={estilos.label}>
                Data de Nascimento *{' '}
                {(!dataNascimento.trim() || dataNascimento.trim().length < 10) && (
                  <span style={{ color: '#dc2626', fontWeight: '800' }}>(Obrigatório - Pendente)</span>
                )}
              </label>
              <input
                type="text"
                value={dataNascimento || 'Pendente (Obrigatório)'}
                readOnly
                disabled
                aria-readonly="true"
                style={{
                  ...estilos.inputSomenteLeitura,
                  borderColor:
                    !dataNascimento.trim() || dataNascimento.trim().length < 10 ? '#dc2626' : '#cbd5e1',
                  backgroundColor:
                    !dataNascimento.trim() || dataNascimento.trim().length < 10 ? '#fef2f2' : '#f1f5f9',
                  color:
                    !dataNascimento.trim() || dataNascimento.trim().length < 10 ? '#991b1b' : '#1e293b',
                }}
              />
            </div>
          </div>
        </section>

        {/* SEÇÃO 2: VEÍCULOS REGISTRADOS E CHAVE PIX BLOQUEADA PARA EDIÇÃO */}
        <section style={estilos.cardBoxSecao}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginBottom: '1.25rem',
              borderBottom: '1px solid #e2e8f0',
              paddingBottom: '0.75rem',
            }}
          >
            <h2 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
              🚚 Veículos Registados ({veiculosFrota.length})
            </h2>
            <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: '600' }}>
              🔒 A chave PIX de cada placa é apenas para consulta e não pode ser editada nesta tela.
            </span>
          </div>

          <div style={estilos.gridPlacas}>
            {veiculosFrota.length > 0 ? (
              veiculosFrota.map((itemFrota, index) => (
                <div key={`${itemFrota.placa}_${index}`} style={estilos.cartaoPlaca}>
                  <div style={estilos.cabecalhoPlaca}>BRASIL</div>
                  <div style={estilos.textoPlaca}>{itemFrota.placa}</div>

                  <div style={estilos.areaPixBloqueado}>
                    <span style={estilos.rotuloPixBloqueado}>🔒 PIX Cadastrado (Não editável)</span>
                    <input
                      type="text"
                      value={itemFrota.chavePix || 'Sem PIX cadastrado'}
                      readOnly
                      aria-readonly="true"
                      disabled
                      title="Chave PIX bloqueada para edição nesta tela"
                      style={estilos.campoPixSomenteLeitura}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                Nenhum veículo encontrado para este CPF no banco de dados.
              </p>
            )}
          </div>
        </section>

        {/* MODAL PARA VINCULAR NOVO VEÍCULO */}
        {mostrarModal && (
          <div style={estilos.overlayModal}>
            <div style={estilos.conteudoModal}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  borderBottom: '1px solid #e2e8f0',
                  paddingBottom: '0.75rem',
                }}
              >
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  🚚 Cadastrar Nova Placa
                </h3>
                <button onClick={() => setMostrarModal(false)} style={estilos.botaoFecharModal}>
                  ✖
                </button>
              </div>

              <form
                onSubmit={handleCadastrarNovaPlaca}
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
              >
                <div>
                  <label style={estilos.label}>Placa do Veículo *</label>
                  <input
                    type="text"
                    value={novaPlacaInput}
                    onChange={(e) => setNovaPlacaInput(e.target.value.toUpperCase())}
                    placeholder="Ex: XYZ9876"
                    required
                    autoCapitalize="characters"
                    style={{ ...estilos.input, textTransform: 'uppercase', fontWeight: '800' }}
                  />
                </div>

                <div>
                  <label style={estilos.label}>Chave Pix para Recebimento (Opcional)</label>
                  <input
                    type="text"
                    value={pixInput}
                    onChange={(e) => setPixInput(e.target.value)}
                    placeholder="E-mail, Telefone ou CPF"
                    style={estilos.input}
                  />
                </div>

                <div>
                  <label style={estilos.label}>Contacto do Veículo (Opcional)</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={contatoInput}
                    onChange={(e) => setContatoInput(e.target.value)}
                    placeholder="(00) 00000-0000"
                    style={estilos.input}
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setMostrarModal(false)}
                    style={estilos.botaoCancelarModal}
                  >
                    Cancelar
                  </button>
                  <button type="submit" disabled={carregando} style={estilos.botaoConfirmarModal}>
                    {carregando ? '⏳ A gravar...' : '✅ Salvar'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const estilos: { [key: string]: React.CSSProperties } = {
  carregandoContainer: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100dvh',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    fontWeight: 'bold',
  },
  headerFlex: {
    marginBottom: '1.25rem',
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: '1rem',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertaObrigatorio: {
    marginBottom: '1.25rem',
    padding: '0.9rem 1.1rem',
    borderRadius: '10px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fca5a5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gridDadosFavorecido: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1rem',
  },
  label: {
    display: 'block',
    fontSize: '0.78rem',
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: '0.35rem',
    textTransform: 'uppercase',
  },
  input: {
    width: '100%',
    minHeight: '46px',
    padding: '0.65rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#ffffff',
    color: '#0f172a',
    fontSize: '0.95rem',
    fontWeight: '600',
    outline: 'none',
    boxSizing: 'border-box',
  },
  inputSomenteLeitura: {
    width: '100%',
    minHeight: '46px',
    padding: '0.65rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f1f5f9',
    color: '#1e293b',
    fontSize: '0.95rem',
    fontWeight: '700',
    cursor: 'not-allowed',
    outline: 'none',
    boxSizing: 'border-box',
  },
  botaoAdicionar: {
    backgroundColor: '#16a34a',
    color: '#ffffff',
    border: 'none',
    minHeight: '44px',
    padding: '0.75rem 1.25rem',
    borderRadius: '10px',
    fontWeight: '800',
    fontSize: '0.9rem',
    cursor: 'pointer',
  },
  cardBoxSecao: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    padding: '1.25rem',
    border: '1px solid #cbd5e1',
    boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
  },
  gridPlacas: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
    gap: '1rem',
  },
  cartaoPlaca: {
    border: '2px solid #0f172a',
    borderRadius: '10px',
    backgroundColor: '#ffffff',
    textAlign: 'center',
    overflow: 'hidden',
    boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
    display: 'flex',
    flexDirection: 'column',
  },
  cabecalhoPlaca: {
    backgroundColor: '#003399',
    color: '#ffffff',
    fontSize: '0.65rem',
    fontWeight: '800',
    padding: '0.25rem 0',
    letterSpacing: '1px',
  },
  textoPlaca: {
    fontSize: '1.35rem',
    fontWeight: '900',
    color: '#0f172a',
    padding: '0.55rem 0.5rem',
    letterSpacing: '2px',
    backgroundColor: '#ffffff',
  },
  areaPixBloqueado: {
    backgroundColor: '#f8fafc',
    borderTop: '1px solid #e2e8f0',
    padding: '0.65rem 0.75rem',
    textAlign: 'left',
  },
  rotuloPixBloqueado: {
    display: 'block',
    fontSize: '0.7rem',
    fontWeight: '800',
    color: '#475569',
    marginBottom: '0.3rem',
  },
  campoPixSomenteLeitura: {
    width: '100%',
    padding: '0.45rem 0.6rem',
    borderRadius: '7px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#e2e8f0',
    color: '#1e293b',
    fontSize: '0.82rem',
    fontWeight: '700',
    cursor: 'not-allowed',
    boxSizing: 'border-box',
  },
  overlayModal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: '1rem',
  },
  conteudoModal: {
    backgroundColor: '#ffffff',
    borderRadius: '16px',
    padding: '1.25rem',
    width: '100%',
    maxWidth: '440px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
    boxSizing: 'border-box',
  },
  botaoFecharModal: {
    background: 'none',
    border: 'none',
    fontSize: '1.2rem',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  botaoCancelarModal: {
    flex: 1,
    minHeight: '44px',
    padding: '0.75rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f1f5f9',
    color: '#475569',
    fontWeight: '700',
    cursor: 'pointer',
  },
  botaoConfirmarModal: {
    flex: 1,
    minHeight: '44px',
    padding: '0.75rem',
    borderRadius: '10px',
    border: 'none',
    backgroundColor: '#16a34a',
    color: '#ffffff',
    fontWeight: '800',
    cursor: 'pointer',
  },
};