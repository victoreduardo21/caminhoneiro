'use client';

/**
 * ============================================================================
 * PORTAL DO CAMINHONEIRO - TELA DE CADASTRO (SINCRONIZADA COM O BACKEND)
 * Localização: caminhoneiro/app/cadastro/page.tsx
 * Tecnologias: Next.js (App Router), React, TypeScript
 * Descrição: Envia a lista de veículos no formato exato esperado pelo backend:
 *            veiculos: [{ placa: string, chavePix: string }]
 * ============================================================================
 */

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const IMAGEM_FUNDO_BANNER =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQyfrvxs2yRce11kl5ltlpEM7YWxSKeOtLMjjNRn_ioOA&s=10';

interface VeiculoItem {
  placa: string;
  chavePix: string;
}

export default function CadastroCaminhoneiroPage() {
  const router = useRouter();

  // Estados dos campos de cadastro
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [contato, setContato] = useState('');
  const [pis, setPis] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [pixGeral, setPixGeral] = useState('');
  const [senha, setSenha] = useState('');

  // Lista dinâmica de veículos (Placa + PIX individual por caminhão)
  const [listaVeiculos, setListaVeiculos] = useState<VeiculoItem[]>([
    { placa: '', chavePix: '' }
  ]);

  const [carregando, setCarregando] = useState(false);
  const [mensagemStatus, setMensagemStatus] = useState('');

  // ENDEREÇO DA API BACKEND
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  /**
   * MÁSCARA AUTOMÁTICA OBRIGATÓRIA PARA DATA DE NASCIMENTO (DD/MM/AAAA)
   */
  const handleDataNascimentoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let valor = e.target.value.replace(/\D/g, '');

    if (valor.length > 8) {
      valor = valor.slice(0, 8);
    }

    if (valor.length > 4) {
      valor = `${valor.slice(0, 2)}/${valor.slice(2, 4)}/${valor.slice(4)}`;
    } else if (valor.length > 2) {
      valor = `${valor.slice(0, 2)}/${valor.slice(2)}`;
    }

    setDataNascimento(valor);
  };

  /**
   * VALIDAÇÃO DE FORMATO DE PLACA (MERCOSUL E TRADICIONAL)
   */
  const validarPlacaIndividual = (placa: string) => {
    const placaLimpa = String(placa || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const regexPlaca = /^[A-Z]{3}[0-9]{1}[A-Z0-9]{1}[0-9]{2}$/;
    return regexPlaca.test(placaLimpa);
  };

  // Manipulação da lista dinâmica de veículos
  const handleAdicionarVeiculo = () => {
    setListaVeiculos([...listaVeiculos, { placa: '', chavePix: pixGeral }]);
  };

  const handleRemoverVeiculo = (index: number) => {
    if (listaVeiculos.length === 1) {
      setListaVeiculos([{ placa: '', chavePix: '' }]);
      return;
    }
    const novaLista = [...listaVeiculos];
    novaLista.splice(index, 1);
    setListaVeiculos(novaLista);
  };

  const handleAlterarVeiculo = (index: number, campo: 'placa' | 'chavePix', valor: string) => {
    const novaLista = [...listaVeiculos];
    novaLista[index][campo] = campo === 'placa' ? String(valor || '').toUpperCase() : valor;
    setListaVeiculos(novaLista);
  };

  // Envio do formulário para o backend
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nome || !cpf || !senha) {
      setMensagemStatus('⚠️ Preencha os campos obrigatórios (Nome, CPF e Senha).');
      return;
    }

    // Validação de formato da Data de Nascimento (DD/MM/AAAA)
    const dataLimpa = dataNascimento.trim();
    if (dataLimpa && !/^\d{2}\/\d{2}\/\d{4}$/.test(dataLimpa)) {
      setMensagemStatus('⚠️ A Data de Nascimento precisa ser no formato completo DD/MM/AAAA (ex: 01/09/2002).');
      return;
    }

    // MONTAGEM DEFENSIVA DA LISTA DE VEÍCULOS
    const veiculosTratados = listaVeiculos
      .map((v) => {
        const pClean = String(v?.placa || '').replace(/[^A-Z0-9]/gi, '').toUpperCase().trim();
        const pixClean = String(v?.chavePix || '').trim() || String(pixGeral || '').trim();
        return {
          placa: pClean,
          chavePix: pixClean,
        };
      })
      .filter((v) => v.placa !== '');

    if (veiculosTratados.length === 0) {
      setMensagemStatus('⚠️ Informe ao menos uma placa de veículo válida.');
      return;
    }

    // Validar placas
    const placasInvalidas = veiculosTratados.filter((v) => !validarPlacaIndividual(v.placa));
    if (placasInvalidas.length > 0) {
      setMensagemStatus(`⚠️ A placa "${placasInvalidas[0].placa}" é inválida! Digite apenas a placa (ex: ABC1D23 ou XYZ9876).`);
      return;
    }

    const listaPlacasSimples = Array.from(new Set(veiculosTratados.map((v) => v.placa)));

    setCarregando(true);
    setMensagemStatus('⏳ A criar o seu registo no sistema...');

    const cpfLimpo = cpf.replace(/\D/g, '');

    // Payload idêntico ao modelo Mongoose (Caminhoneiro.js)
    const payload = {
      nome: nome.trim(),
      cpf: cpfLimpo,
      whatsapp: whatsapp || contato || '',
      contato: contato || whatsapp || '',
      pis: pis.trim(),
      dataNascimento: dataLimpa,
      pix: pixGeral.trim(),
      placa: listaPlacasSimples[0] || '',
      placas: listaPlacasSimples,
      veiculos: veiculosTratados,
      senha,
    };

    try {
      const baseUrl = apiUrl.replace(/\/$/, '');
      const endpoint = `${baseUrl}/caminhoneiros/registro`;

      const resposta = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const resultado = await resposta.json();

      if (!resposta.ok || !resultado.sucesso) {
        throw new Error(resultado.mensagem || 'Erro ao realizar o registo.');
      }

      setMensagemStatus(`🎉 ${resultado.mensagem}`);

      setTimeout(() => {
        router.push('/');
      }, 1500);
    } catch (erro: any) {
      console.error('❌ Erro no registo:', erro);

      if (erro.message === 'Failed to fetch') {
        setMensagemStatus(`❌ Não foi possível conectar ao servidor (${apiUrl}). Verifique sua conexão ou status do backend.`);
      } else {
        setMensagemStatus(`❌ ${erro.message}`);
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div style={estilos.containerGeral}>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        @media (max-width: 640px) {
          .card-elevado-cadastro {
            padding: 1.25rem 0.9rem !important;
            border-radius: 18px !important;
            max-width: 100% !important;
          }

          .grid-form-cadastro {
            grid-template-columns: 1fr !important;
            gap: 0.65rem !important;
          }

          .campo-span-2 {
            grid-column: span 1 !important;
          }

          .linha-veiculo-cadastro {
            flex-wrap: wrap !important;
          }

          .titulo-cadastro {
            font-size: 1.3rem !important;
          }

          .subtitulo-cadastro {
            font-size: 0.78rem !important;
          }
        }
      `}</style>

      <div className="card-elevado-cadastro" style={estilos.cardElevado}>

        <div style={estilos.cabecalho}>
          <div style={estilos.badgePortal}>NOVO REGISTO • Proprietário Caminhão</div>
          <h1 className="titulo-cadastro" style={estilos.tituloModal}>Crie a sua Conta</h1>
          <p className="subtitulo-cadastro" style={estilos.subtituloModal}>
            Preencha os seus dados para consultar minutas e extratos de frete
          </p>
        </div>

        {mensagemStatus && (
          <div style={{
            ...estilos.caixaStatus,
            backgroundColor: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️')
              ? 'rgba(127, 29, 29, 0.72)'
              : mensagemStatus.includes('🎉')
                ? 'rgba(6, 78, 59, 0.78)'
                : 'rgba(19, 78, 74, 0.75)',
            color: '#ffffff',
            borderColor: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️')
              ? 'rgba(248, 113, 113, 0.6)'
              : mensagemStatus.includes('🎉')
                ? 'rgba(52, 211, 153, 0.65)'
                : 'rgba(94, 234, 212, 0.6)',
          }}>
            {mensagemStatus}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ marginTop: '0.9rem' }}>

          <div className="grid-form-cadastro" style={estilos.gridForm}>

            {/* NOME COMPLETO */}
            <div className="campo-span-2" style={{ gridColumn: 'span 2' }}>
              <label style={estilos.label}>Nome Completo *</label>
              <input
                type="text"
                required
                placeholder="Digite o nome completo"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                style={estilos.inputSofisticado}
              />
            </div>

            {/* CPF */}
            <div>
              <label style={estilos.label}>CPF *</label>
              <input
                type="text"
                required
                placeholder="000.000.000-00"
                value={cpf}
                onChange={(e) => setCpf(e.target.value)}
                style={estilos.inputSofisticado}
              />
            </div>

            {/* CONTATO / WHATSAPP */}
            <div>
              <label style={estilos.label}>Contato / WhatsApp</label>
              <input
                type="text"
                placeholder="(00) 00000-0000"
                value={contato}
                onChange={(e) => setContato(e.target.value)}
                style={estilos.inputSofisticado}
              />
            </div>

            {/* PIS */}
            <div>
              <label style={estilos.label}>PIS</label>
              <input
                type="text"
                placeholder="000.00000.00-0"
                value={pis}
                onChange={(e) => setPis(e.target.value)}
                style={estilos.inputSofisticado}
              />
            </div>

            {/* DATA DE NASCIMENTO */}
            <div>
              <label style={estilos.label}>Data de Nascimento</label>
              <input
                type="text"
                maxLength={10}
                placeholder="DD/MM/AAAA"
                value={dataNascimento}
                onChange={handleDataNascimentoChange}
                style={estilos.inputSofisticado}
              />
            </div>

            {/* CHAVE PIX GERAL */}
            <div className="campo-span-2" style={{ gridColumn: 'span 2' }}>
              <label style={estilos.label}>Chave PIX Geral / Padrão (OPCIONAL)</label>
              <input
                type="text"
                placeholder="Digite a chave PIX padrão"
                value={pixGeral}
                onChange={(e) => setPixGeral(e.target.value)}
                style={estilos.inputSofisticado}
              />
            </div>

            {/* SESSÃO DINÂMICA DE VEÍCULOS E PLACAS */}
            <div className="campo-span-2" style={estilos.boxVeiculos}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '0.75rem', color: '#ecfdf5', textTransform: 'uppercase' }}>
                  🚚 Veículos e Placas *
                </strong>
                <button
                  type="button"
                  onClick={handleAdicionarVeiculo}
                  style={estilos.botaoAdicionarVeiculo}
                >
                  ➕ Adicionar Caminhão
                </button>
              </div>

              {listaVeiculos.map((v, index) => (
                <div key={index} className="linha-veiculo-cadastro" style={{ display: 'flex', gap: '0.45rem', marginBottom: '0.4rem', alignItems: 'center' }}>
                  <div style={{ flex: '1 1 120px', minWidth: '110px' }}>
                    <input
                      type="text"
                      required
                      placeholder="Placa (ex: ABC1D23)"
                      value={v.placa}
                      onChange={(e) => handleAlterarVeiculo(index, 'placa', e.target.value)}
                      style={estilos.inputSofisticado}
                    />
                  </div>

                  <div style={{ flex: '1.5 1 160px', minWidth: '140px' }}>
                    <input
                      type="text"
                      placeholder="PIX específico desta placa"
                      value={v.chavePix}
                      onChange={(e) => handleAlterarVeiculo(index, 'chavePix', e.target.value)}
                      style={estilos.inputSofisticado}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemoverVeiculo(index)}
                    style={estilos.botaoRemoverVeiculo}
                    title="Remover veículo"
                  >
                    🗑️
                  </button>
                </div>
              ))}
              <span style={{ fontSize: '0.7rem', color: '#a7f3d0', display: 'block', marginTop: '0.25rem' }}>
                💡 Formatos aceitos: ABC1D23 (Mercosul) ou ABC1234 (Padrão Antigo).
              </span>
            </div>

            {/* SENHA */}
            <div className="campo-span-2" style={{ gridColumn: 'span 2' }}>
              <label style={estilos.label}>Senha *</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                style={estilos.inputSofisticado}
              />
            </div>

          </div>

          <button type="submit" disabled={carregando} style={estilos.botaoPrincipal}>
            {carregando ? '⏳ A criar registo...' : '💾 Finalizar Registo'}
          </button>
        </form>

        <div style={estilos.rodapeCard}>
          <span style={{ color: '#d1fae5' }}>Já tem uma conta? </span>
          <Link href="/" style={estilos.linkLogin}>
            Fazer Login
          </Link>
        </div>

      </div>

    </div>
  );
}

const estilos: { [key: string]: React.CSSProperties } = {
  containerGeral: {
    minHeight: '100dvh',
    width: '100%',
    backgroundColor: '#042f2e',
    backgroundImage: `linear-gradient(135deg, rgba(4, 47, 46, 0.56) 0%, rgba(15, 23, 42, 0.52) 100%), url("${IMAGEM_FUNDO_BANNER}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem 0.75rem',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  cardElevado: {
    background: 'linear-gradient(155deg, rgba(16, 185, 129, 0.24) 0%, rgba(4, 47, 46, 0.64) 55%, rgba(13, 148, 136, 0.28) 100%)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1.5px solid rgba(110, 231, 183, 0.55)',
    padding: '1.65rem 1.5rem',
    borderRadius: '22px',
    maxWidth: '520px',
    width: '100%',
    boxShadow: '0 0 35px rgba(16, 185, 129, 0.22), inset 0 1px 1px rgba(209, 250, 229, 0.35)',
  },
  cabecalho: {
    textAlign: 'center',
  },
  badgePortal: {
    display: 'inline-block',
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    border: '1px solid rgba(110, 231, 183, 0.45)',
    color: '#a7f3d0',
    fontSize: '0.65rem',
    fontWeight: '800',
    letterSpacing: '0.8px',
    padding: '0.28rem 0.7rem',
    borderRadius: '20px',
    marginBottom: '0.45rem',
  },
  tituloModal: {
    margin: 0,
    fontSize: '1.45rem',
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: '-0.4px',
  },
  subtituloModal: {
    margin: '0.2rem 0 0 0',
    fontSize: '0.8rem',
    color: '#d1fae5',
    lineHeight: 1.4,
  },
  caixaStatus: {
    padding: '0.65rem',
    borderRadius: '10px',
    fontSize: '0.8rem',
    fontWeight: '600',
    marginTop: '0.85rem',
    textAlign: 'center',
    border: '1px solid',
  },
  gridForm: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '0.7rem',
  },
  label: {
    display: 'block',
    marginBottom: '0.25rem',
    fontSize: '0.7rem',
    fontWeight: '700',
    color: '#ecfdf5',
    textTransform: 'uppercase',
    letterSpacing: '0.4px',
  },
  inputSofisticado: {
    width: '100%',
    padding: '0.58rem 0.75rem',
    borderRadius: '9px',
    border: '1px solid rgba(110, 231, 183, 0.35)',
    backgroundColor: 'rgba(4, 47, 46, 0.55)',
    color: '#ffffff',
    fontSize: '0.85rem',
    fontWeight: '600',
    outline: 'none',
    boxSizing: 'border-box',
  },
  boxVeiculos: {
    gridColumn: 'span 2',
    backgroundColor: 'rgba(4, 47, 46, 0.48)',
    padding: '0.75rem',
    borderRadius: '11px',
    border: '1px solid rgba(110, 231, 183, 0.3)',
  },
  botaoAdicionarVeiculo: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    color: '#a7f3d0',
    border: '1px solid rgba(110, 231, 183, 0.5)',
    borderRadius: '6px',
    padding: '0.28rem 0.55rem',
    fontWeight: '700',
    fontSize: '0.7rem',
    cursor: 'pointer',
  },
  botaoRemoverVeiculo: {
    backgroundColor: 'rgba(127, 29, 29, 0.55)',
    color: '#fecaca',
    border: '1px solid rgba(248, 113, 113, 0.5)',
    borderRadius: '7px',
    padding: '0.48rem 0.6rem',
    fontWeight: '700',
    cursor: 'pointer',
    flexShrink: 0,
  },
  botaoPrincipal: {
    width: '100%',
    marginTop: '1rem',
    padding: '0.75rem',
    background: 'linear-gradient(90deg, #059669 0%, #10b981 50%, #0d9488 100%)',
    color: '#ffffff',
    border: '1px solid rgba(167, 243, 208, 0.5)',
    borderRadius: '11px',
    fontWeight: '700',
    fontSize: '0.9rem',
    cursor: 'pointer',
    boxShadow: '0 8px 20px rgba(16, 185, 129, 0.32)',
  },
  rodapeCard: {
    textAlign: 'center',
    marginTop: '1rem',
    paddingTop: '0.75rem',
    borderTop: '1px solid rgba(110, 231, 183, 0.25)',
    fontSize: '0.82rem',
  },
  linkLogin: {
    color: '#6ee7b7',
    fontWeight: '700',
    textDecoration: 'none',
    marginLeft: '0.35rem',
  },
};
