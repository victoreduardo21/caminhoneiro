'use client';

/**
 * ============================================================================
 * TELA: EXTRATO DE DIESEL DO CAMINHONEIRO (ABASTECIMENTOS E DESCONTOS)
 * Localização no Projeto: caminhoneiro/app/diesel/page.tsx
 * Rota no Navegador: /diesel
 * Tecnologias: Next.js (App Router), React, TypeScript
 * Descrição: Exibe ao motorista todos os abastecimentos importados para suas
 *            placas e o histórico detalhado de descontos já realizados.
 * ============================================================================
 */

import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';

interface ItemAbastecimento {
  _id?: string;
  id?: string;
  pontoAbastecimento?: string;
  fornecedor?: string;
  dataOcorrencia: string;
  numAbastecimento: string;
  placa: string;
  litros?: number;
  precoLitroAplicado?: number;
  valorAbastecido: number;
  valorDescontado: number;
  valorPendente: number;
}

interface HistoricoDesconto {
  _id?: string;
  id?: string;
  numAbastecimento: string;
  placa: string;
  dataAbastecimento: string;
  dataDesconto: string;
  valorAbatido: number;
}

interface ResumoPlacaDiesel {
  placa: string;
  motorista: string;
  cpf: string;
  totalLitros?: number;
  totalAbastecido: number;
  totalDescontado: number;
  totalPendente: number;
  abastecimentos: ItemAbastecimento[];
}

export default function DieselCaminhoneiroPage() {
  const apiUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');

  const [minhasPlacas, setMinhasPlacas] = useState<string[]>([]);
  const [placaSelecionada, setPlacaSelecionada] = useState<string>('');

  const [dadosDieselPlaca, setDadosDieselPlaca] = useState<ResumoPlacaDiesel | null>(null);
  const [historicoDescontos, setHistoricoDescontos] = useState<HistoricoDesconto[]>([]);
  const [abaAtiva, setAbaAtiva] = useState<'ABASTECIMENTOS' | 'DESCONTOS'>('ABASTECIMENTOS');

  const [carregando, setCarregando] = useState<boolean>(false);
  const [mensagemStatus, setMensagemStatus] = useState<string>('');

  const formatarMoeda = (val: number) => {
    return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const formatarDataBR = (dataTexto?: string) => {
    if (!dataTexto || dataTexto === '-') return '-';
    if (dataTexto.includes('/')) return dataTexto;
    const partes = dataTexto.split('T')[0].split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return dataTexto;
  };

  /**
   * CONSULTA ABASTECIMENTOS E HISTÓRICO DE DESCONTOS DA PLACA NO BACKEND
   */
  const carregarDieselDaPlaca = useCallback(async (placaBusca: string) => {
    const placaLimpa = String(placaBusca || '').toUpperCase().trim();
    if (!placaLimpa) {
      setMensagemStatus('⚠️ Nenhuma placa selecionada para consulta.');
      return;
    }

    setCarregando(true);
    setMensagemStatus(`⏳ A carregar extrato de diesel do veículo ${placaLimpa}...`);

    try {
      // 1. Busca abastecimentos agrupados e filtra pela placa do motorista
      const respAbast = await fetch(`${apiUrl}/api/diesel/agrupado-por-placa`);
      const resAbast = await respAbast.json();

      if (respAbast.ok && Array.isArray(resAbast.dados)) {
        const encontrado = resAbast.dados.find(
          (item: ResumoPlacaDiesel) => String(item.placa || '').toUpperCase().trim() === placaLimpa
        );
        setDadosDieselPlaca(encontrado || null);

        if (!encontrado) {
          setMensagemStatus(`ℹ️ Nenhum abastecimento de diesel registado para a placa ${placaLimpa}.`);
        } else {
          setMensagemStatus(`✅ Extrato de diesel atualizado para o veículo ${placaLimpa}.`);
        }
      }

      // 2. Busca histórico detalhado de descontos efetuados para esta placa
      const respHist = await fetch(`${apiUrl}/api/diesel/historico/${encodeURIComponent(placaLimpa)}`);
      const resHist = await respHist.json();

      if (respHist.ok && Array.isArray(resHist.dados)) {
        setHistoricoDescontos(resHist.dados);
      } else {
        setHistoricoDescontos([]);
      }
    } catch (erro) {
      console.error('Erro ao buscar diesel do motorista:', erro);
      setMensagemStatus('❌ Não foi possível conectar ao servidor para consultar o diesel.');
    } finally {
      setCarregando(false);
    }
  }, [apiUrl]);

  /**
   * LÊ AS PLACAS DO MOTORISTA LOGADO NO LOCALSTORAGE
   */
  useEffect(() => {
    const dadosSalvos =
      localStorage.getItem('motorista') ||
      localStorage.getItem('usuario') ||
      localStorage.getItem('user');

    let listaPlacasMotorista: string[] = [];

    if (dadosSalvos) {
      try {
        const obj = JSON.parse(dadosSalvos);
        if (Array.isArray(obj.veiculos) && obj.veiculos.length > 0) {
          listaPlacasMotorista = obj.veiculos.map((v: any) => String(v.placa || '').trim().toUpperCase());
        } else if (Array.isArray(obj.placas) && obj.placas.length > 0) {
          listaPlacasMotorista = obj.placas.map((p: string) => String(p).trim().toUpperCase());
        } else if (obj.placa || obj.cavalo) {
          listaPlacasMotorista = [String(obj.placa || obj.cavalo).trim().toUpperCase()];
        }
      } catch (e) {
        console.warn('⚠️ Falha ao ler dados da sessão local.');
      }
    }

    const placasLimpas = Array.from(new Set(listaPlacasMotorista.filter(Boolean)));
    setMinhasPlacas(placasLimpas);

    if (placasLimpas.length > 0) {
      const primeiraPlaca = placasLimpas[0];
      setPlacaSelecionada(primeiraPlaca);
      carregarDieselDaPlaca(primeiraPlaca);
    } else {
      setMensagemStatus('ℹ️ Nenhuma placa encontrada na sua conta.');
    }
  }, [carregarDieselDaPlaca]);

  const handleTrocarPlaca = (novaPlaca: string) => {
    setPlacaSelecionada(novaPlaca);
    if (novaPlaca) {
      carregarDieselDaPlaca(novaPlaca);
    }
  };

  const totalAbastecido = dadosDieselPlaca?.totalAbastecido || 0;
  const totalDescontado = dadosDieselPlaca?.totalDescontado || 0;
  const totalPendente = dadosDieselPlaca?.totalPendente || 0;
  const listaAbastecimentos = dadosDieselPlaca?.abastecimentos || [];

  return (
    <div style={{ minHeight: '100dvh', backgroundColor: '#f8fafc', color: '#0f172a', overflowX: 'hidden' }}>
      <style jsx global>{`
        .area-conteudo-pagina {
          padding: 1.25rem;
          box-sizing: border-box;
          transition: margin-left 0.2s ease, width 0.2s ease;
        }

        @media (min-width: 769px) {
          .area-conteudo-pagina {
            margin-left: 260px !important;
            width: calc(100% - 260px) !important;
            max-width: calc(100% - 260px) !important;
            padding-top: 1.25rem !important;
          }
        }

        @media (max-width: 768px) {
          .area-conteudo-pagina {
            margin-left: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 1rem !important;
            padding-top: 85px !important;
          }
        }
      `}</style>

      <Navbar />

      <main className="area-conteudo-pagina">
        {/* CABEÇALHO E SELETOR DE PLACA */}
        <header style={estilos.headerFlex}>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
              ⛽ Extrato de Diesel
            </h1>
            <p style={{ color: '#64748b', margin: '0.25rem 0 0 0', fontSize: '0.85rem', fontWeight: '500' }}>
              Acompanhe seus abastecimentos realizados e os valores já descontados
            </p>
          </div>

          <div style={estilos.caixaSeletor}>
            <span style={{ fontSize: '0.85rem', fontWeight: '800', color: '#475569' }}>Veículo:</span>

            {minhasPlacas.length > 0 ? (
              <select
                value={placaSelecionada}
                onChange={(e) => handleTrocarPlaca(e.target.value)}
                style={estilos.selectPlaca}
              >
                {minhasPlacas.map((p, idx) => (
                  <option key={idx} value={p}>
                    🚚 {p}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={placaSelecionada}
                onChange={(e) => setPlacaSelecionada(e.target.value.toUpperCase())}
                placeholder="Placa"
                style={estilos.inputPlaca}
              />
            )}

            <button
              onClick={() => carregarDieselDaPlaca(placaSelecionada)}
              disabled={carregando}
              style={estilos.botaoAtualizar}
            >
              {carregando ? '⏳' : '🔍 Atualizar'}
            </button>
          </div>
        </header>

        {mensagemStatus && (
          <div style={{
            padding: '0.85rem',
            borderRadius: '10px',
            fontSize: '0.85rem',
            fontWeight: '700',
            marginBottom: '1.25rem',
            backgroundColor: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#fef2f2' : mensagemStatus.includes('✅') ? '#f0fdf4' : '#eff6ff',
            color: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#991b1b' : mensagemStatus.includes('✅') ? '#166534' : '#1e40af',
            border: '1px solid',
            borderColor: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#fecaca' : mensagemStatus.includes('✅') ? '#bbf7d0' : '#bfdbfe',
          }}>
            {mensagemStatus}
          </div>
        )}

        {/* CARDS RESUMO DE DIESEL */}
        <section style={estilos.gridTotais}>
          <div style={estilos.cardKpi}>
            <span style={estilos.tituloKpi}>⛽ TOTAL ABASTECIDO</span>
            <p style={{ ...estilos.valorKpi, color: '#0f172a', margin: '0.4rem 0' }}>
              {formatarMoeda(totalAbastecido)}
            </p>
            <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600' }}>
              {listaAbastecimentos.length} abastecimento(s) registado(s)
            </span>
          </div>

          <div style={estilos.cardKpiPago}>
            <span style={estilos.tituloKpiPago}>✅ JÁ DESCONTADO</span>
            <p style={{ ...estilos.valorKpi, color: '#16a34a', margin: '0.4rem 0' }}>
              {formatarMoeda(totalDescontado)}
            </p>
            <span style={{ fontSize: '0.75rem', color: '#14532d', fontWeight: '600' }}>
              {historicoDescontos.length} desconto(s) efetuado(s)
            </span>
          </div>

          <div style={estilos.cardKpiPendente}>
            <span style={estilos.tituloKpiPendente}>⏳ SALDO PENDENTE A DESCONTAR</span>
            <p style={{ ...estilos.valorKpi, color: totalPendente > 0 ? '#dc2626' : '#16a34a', margin: '0.4rem 0' }}>
              {formatarMoeda(totalPendente)}
            </p>
            <span style={{ fontSize: '0.75rem', color: '#78350f', fontWeight: '600' }}>
              {totalPendente > 0 ? 'Aguardando abatimento nos próximos fretes' : 'Nenhum valor pendente'}
            </span>
          </div>
        </section>

        {/* ABAS DE NAVEGAÇÃO */}
        <div style={estilos.containerAbas}>
          <button
            onClick={() => setAbaAtiva('ABASTECIMENTOS')}
            style={{ ...estilos.botaoAba, ...(abaAtiva === 'ABASTECIMENTOS' ? estilos.botaoAbaAtivo : {}) }}
          >
            ⛽ Meus Abastecimentos ({listaAbastecimentos.length})
          </button>
          <button
            onClick={() => setAbaAtiva('DESCONTOS')}
            style={{ ...estilos.botaoAba, ...(abaAtiva === 'DESCONTOS' ? estilos.botaoAbaAtivoVerde : {}) }}
          >
            ✅ Histórico de Descontos ({historicoDescontos.length})
          </button>
        </div>

        {/* TABELAS */}
        <section style={estilos.cardBoxTabela}>
          {abaAtiva === 'ABASTECIMENTOS' ? (
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <table style={estilos.tabela}>
                <thead>
                  <tr>
                    <th style={estilos.th}>Data Abastecimento</th>
                    <th style={estilos.th}>Nº Abast.</th>
                    <th style={estilos.th}>Posto / Fornecedor</th>
                    <th style={estilos.th}>Litros</th>
                    <th style={estilos.th}>Valor / Litro</th>
                    <th style={estilos.th}>Valor Total</th>
                    <th style={estilos.th}>Já Descontado</th>
                    <th style={estilos.th}>Falta Descontar</th>
                  </tr>
                </thead>
                <tbody>
                  {listaAbastecimentos.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748b', fontWeight: '600' }}>
                        Nenhum abastecimento encontrado para esta placa.
                      </td>
                    </tr>
                  ) : (
                    listaAbastecimentos.map((abs, idx) => (
                      <tr key={abs._id || abs.id || `abs_mot_${idx}`} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ ...estilos.td, fontWeight: '700' }}>📅 {abs.dataOcorrencia}</td>
                        <td style={estilos.td}>{abs.numAbastecimento}</td>
                        <td style={estilos.td}>{abs.pontoAbastecimento || abs.fornecedor || '-'}</td>
                        <td style={{ ...estilos.td, fontWeight: '700', color: '#0369a1' }}>
                          {abs.litros ? `${Number(abs.litros).toFixed(2)} L` : '-'}
                        </td>
                        <td style={estilos.td}>
                          {abs.precoLitroAplicado ? formatarMoeda(abs.precoLitroAplicado) : '-'}
                        </td>
                        <td style={{ ...estilos.td, fontWeight: '700' }}>{formatarMoeda(abs.valorAbastecido)}</td>
                        <td style={{ ...estilos.td, color: '#16a34a', fontWeight: '700' }}>
                          {formatarMoeda(abs.valorDescontado)}
                        </td>
                        <td style={{ ...estilos.td, fontWeight: '800', color: abs.valorPendente > 0 ? '#dc2626' : '#16a34a' }}>
                          {abs.valorPendente > 0 ? formatarMoeda(abs.valorPendente) : '✅ Quitado'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <table style={estilos.tabela}>
                <thead>
                  <tr>
                    <th style={estilos.th}>Data do Desconto</th>
                    <th style={estilos.th}>Data do Abastecimento</th>
                    <th style={estilos.th}>Nº Abastecimento</th>
                    <th style={estilos.th}>Placa</th>
                    <th style={estilos.th}>Valor Descontado</th>
                  </tr>
                </thead>
                <tbody>
                  {historicoDescontos.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#64748b', fontWeight: '600' }}>
                        Nenhum desconto de diesel realizado para esta placa ainda.
                      </td>
                    </tr>
                  ) : (
                    historicoDescontos.map((hist, idx) => (
                      <tr key={hist._id || hist.id || `hist_mot_${idx}`} style={{ borderBottom: '1px solid #e2e8f0' }}>
                        <td style={{ ...estilos.td, fontWeight: '800', color: '#2563eb' }}>
                          ✅ {formatarDataBR(hist.dataDesconto)}
                        </td>
                        <td style={estilos.td}>{hist.dataAbastecimento}</td>
                        <td style={estilos.td}>{hist.numAbastecimento}</td>
                        <td style={estilos.td}><strong>{hist.placa}</strong></td>
                        <td style={{ ...estilos.td, fontWeight: '800', color: '#16a34a' }}>
                          - {formatarMoeda(hist.valorAbatido)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

const estilos: { [key: string]: React.CSSProperties } = {
  headerFlex: {
    marginBottom: '1.25rem',
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: '1rem',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  caixaSeletor: {
    display: 'flex',
    gap: '0.5rem',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    padding: '0.5rem 0.75rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
  },
  selectPlaca: {
    minHeight: '40px',
    padding: '0.4rem 0.5rem',
    borderRadius: '6px',
    border: '1px solid #94a3b8',
    fontWeight: '800',
    fontSize: '0.9rem',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    outline: 'none',
  },
  inputPlaca: {
    minHeight: '40px',
    padding: '0.4rem 0.5rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontWeight: '800',
    textAlign: 'center',
    width: '100px',
  },
  botaoAtualizar: {
    minHeight: '40px',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    border: 'none',
    padding: '0.45rem 0.85rem',
    borderRadius: '6px',
    fontWeight: '800',
    cursor: 'pointer',
    fontSize: '0.85rem',
  },
  gridTotais: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '1rem',
    marginBottom: '1.25rem',
  },
  cardKpi: {
    backgroundColor: '#ffffff',
    padding: '1rem',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
  },
  cardKpiPago: {
    backgroundColor: '#f0fdf4',
    padding: '1rem',
    borderRadius: '12px',
    border: '1px solid #bbf7d0',
    boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
  },
  cardKpiPendente: {
    backgroundColor: '#fffbeb',
    padding: '1rem',
    borderRadius: '12px',
    border: '1px solid #fde68a',
    boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
  },
  tituloKpi: { fontSize: '0.75rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' },
  tituloKpiPago: { fontSize: '0.75rem', fontWeight: '800', color: '#166534', textTransform: 'uppercase' },
  tituloKpiPendente: { fontSize: '0.75rem', fontWeight: '800', color: '#b45309', textTransform: 'uppercase' },
  valorKpi: { margin: 0, fontSize: '1.35rem', fontWeight: '800' },
  containerAbas: { display: 'flex', gap: '0.4rem', marginBottom: '1rem', overflowX: 'auto' },
  botaoAba: {
    flex: 1,
    minHeight: '42px',
    padding: '0.5rem 0.75rem',
    backgroundColor: '#e2e8f0',
    color: '#475569',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '800',
    cursor: 'pointer',
    fontSize: '0.85rem',
    whiteSpace: 'nowrap',
  },
  botaoAbaAtivo: { backgroundColor: '#2563eb', color: '#ffffff' },
  botaoAbaAtivoVerde: { backgroundColor: '#16a34a', color: '#ffffff' },
  cardBoxTabela: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    overflow: 'hidden',
    boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
  },
  tabela: { width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' },
  th: {
    padding: '0.75rem 0.85rem',
    backgroundColor: '#f1f5f9',
    color: '#475569',
    fontWeight: '800',
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  },
  td: { padding: '0.75rem 0.85rem', color: '#1e293b', whiteSpace: 'nowrap' },
};