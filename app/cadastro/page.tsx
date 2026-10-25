'use client';

/**
 * ============================================================================
 * PORTAL DO CAMINHONEIRO - TELA DE CADASTRO (COM TRAVA E AVISO DE PLACAS)
 * Localização: caminhoneiro/app/cadastro/page.tsx
 * Tecnologias: Next.js (App Router), React, TypeScript
 * Descrição: Formulário com validação estrita para placas, impedindo a inserção
 *            de dados bancários, marcas ou telefones no campo de veículos.
 * ============================================================================
 */

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CadastroCaminhoneiroPage() {
  const router = useRouter();

  // Estados dos campos de cadastro
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [contato, setContato] = useState('');
  const [pis, setPis] = useState('');
  const [dataNascimento, setDataNascimento] = useState('');
  const [pix, setPix] = useState('');
  const [placasTexto, setPlacasTexto] = useState('');
  const [senha, setSenha] = useState('');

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
   * VALIDAÇÃO STRICT DE FORMATO DE PLACA (MERCUSUL E TRADICIONAL)
   * Placa tradicional: ABC1234
   * Placa Mercosul: ABC1D23
   */
  const validarPlacaIndividual = (placa: string) => {
    const placaLimpa = placa.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const regexPlaca = /^[A-Z]{3}[0-9]{1}[A-Z0-9]{1}[0-9]{2}$/;
    return regexPlaca.test(placaLimpa);
  };

  // Envio do formulário de registo para o backend
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nome || !cpf || !senha || !placasTexto) {
      setMensagemStatus('⚠️ Preencha os campos obrigatórios (Nome, CPF, Placas e Senha).');
      return;
    }

    // Validação de formato da Data de Nascimento (DD/MM/AAAA)
    const dataLimpa = dataNascimento.trim();
    if (dataLimpa && !/^\d{2}\/\d{2}\/\d{4}$/.test(dataLimpa)) {
      setMensagemStatus('⚠️ A Data de Nascimento precisa ser no formato completo DD/MM/AAAA (ex: 01/09/2002).');
      return;
    }

    // TRAVA E TRATAMENTO DE PLACAS
    const listaBruta = placasTexto
      .split(',')
      .map((p) => p.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''))
      .filter((p) => p !== '');

    if (listaBruta.length === 0) {
      setMensagemStatus('⚠️ Informe ao menos uma placa válida.');
      return;
    }

    // Verifica se alguma placa não bate com o padrão
    const placasInvalidas = listaBruta.filter((p) => !validarPlacaIndividual(p));

    if (placasInvalidas.length > 0) {
      setMensagemStatus(`⚠️ A placa "${placasInvalidas[0]}" é inválida! DIGITE APENAS A PLACA (Ex: ABC1D23 ou XYZ9876). Não coloque nomes, dados de conta ou telefone neste campo.`);
      return;
    }

    setCarregando(true);
    setMensagemStatus('⏳ A criar o seu registo no sistema...');

    const cpfLimpo = cpf.replace(/\D/g, '');

    const payload = {
      nome: nome.trim(),
      cpf: cpfLimpo,
      whatsapp: whatsapp || contato,
      contato: contato || whatsapp,
      pis: pis.trim(),
      dataNascimento: dataLimpa,
      pix: pix.trim(),
      placas: listaBruta,
      senha,
    };

    try {
      const baseUrl = apiUrl.replace(/\/$/, '');
      const endpoint = `${baseUrl}/caminhoneiros/registro`;

      const resposta = await fetch(endpoint, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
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
            padding: 1.5rem 1rem !important;
            border-radius: 16px !important;
          }

          .grid-form-cadastro {
            grid-template-columns: 1fr !important;
            gap: 0.85rem !important;
          }

          .campo-span-2 {
            grid-column: span 1 !important;
          }

          .titulo-cadastro {
            font-size: 1.35rem !important;
          }

          .subtitulo-cadastro {
            font-size: 0.8rem !important;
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
            backgroundColor: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#fef2f2' : mensagemStatus.includes('🎉') ? '#f0fdf4' : '#eff6ff',
            color: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#991b1b' : mensagemStatus.includes('🎉') ? '#166534' : '#1e40af',
            borderColor: mensagemStatus.includes('❌') || mensagemStatus.includes('⚠️') ? '#fecaca' : mensagemStatus.includes('🎉') ? '#bbf7d0' : '#bfdbfe',
          }}>
            {mensagemStatus}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ marginTop: '1.25rem' }}>
          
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

            {/* CHAVE PIX / DADOS BANCÁRIOS */}
            <div className="campo-span-2" style={{ gridColumn: 'span 2' }}>
              <label style={estilos.label}>Chave PIX / Dados Bancários (OPCIONAL)</label>
              <input
                type="text"
                placeholder="Digite a chave PIX ou conta bancária aqui"
                value={pix}
                onChange={(e) => setPix(e.target.value)}
                style={estilos.inputSofisticado}
              />
            </div>

            {/* AVISO EM DESTAQUE E CAMPO DE PLACAS */}
            <div className="campo-span-2" style={{ gridColumn: 'span 2' }}>
              
              {/* CAIXA DE ALERTA DE PREENCHIMENTO */}
              <div style={estilos.caixaAlertaPlaca}>
                <strong style={{ display: 'block', fontSize: '0.85rem', color: '#9a3412', marginBottom: '0.25rem' }}>
                  🛑 ATENÇÃO AO PREENCHER AS PLACAS:
                </strong>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#c2410c', lineHeight: '1.4' }}>
                  DIGITE <strong>SOMENTE AS PLACAS DOS VEÍCULOS</strong>. SE TIVER MAIS DE UMA, SEPARE POR VÍRGULA.<br />
                  ❌ <strong>NÃO</strong> DIGITE TELEFONES, BANCOS OU MODELOS DE CAMINHÃO NESTE CAMPO.
                </p>
              </div>

              <label style={estilos.label}>Placas dos Veículos *</label>
              <input
                type="text"
                required
                placeholder="EXEMPLO: ABC1D23, XYZ9876"
                value={placasTexto}
                onChange={(e) => setPlacasTexto(e.target.value.toUpperCase())}
                style={{ ...estilos.inputSofisticado, border: '2px solid #f97316', backgroundColor: '#fff7ed' }}
              />
              <span style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginTop: '0.35rem' }}>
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
          <span style={{ color: '#64748b' }}>Já tem uma conta? </span>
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
    backgroundColor: '#020617',
    backgroundImage: 'radial-gradient(circle at 50% 0%, #1e1b4b 0%, #020617 70%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  cardElevado: {
    backgroundColor: '#ffffff',
    padding: '2.5rem 2rem',
    borderRadius: '24px',
    maxWidth: '640px',
    width: '100%',
    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.1)',
  },
  cabecalho: {
    textAlign: 'center',
  },
  badgePortal: {
    display: 'inline-block',
    backgroundColor: '#eff6ff',
    color: '#2563eb',
    fontSize: '0.7rem',
    fontWeight: '800',
    letterSpacing: '1px',
    padding: '0.35rem 0.85rem',
    borderRadius: '20px',
    marginBottom: '0.75rem',
  },
  tituloModal: {
    margin: 0,
    fontSize: '1.75rem',
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: '-0.5px',
  },
  subtituloModal: {
    margin: '0.35rem 0 0 0',
    fontSize: '0.875rem',
    color: '#64748b',
    lineHeight: 1.5,
  },
  caixaStatus: {
    padding: '0.85rem',
    borderRadius: '10px',
    fontSize: '0.85rem',
    fontWeight: '600',
    marginTop: '1.25rem',
    textAlign: 'center',
    border: '1px solid',
  },
  caixaAlertaPlaca: {
    backgroundColor: '#fff7ed',
    border: '1px solid #ffedd5',
    borderLeft: '4px solid #f97316',
    padding: '0.75rem',
    borderRadius: '8px',
    marginBottom: '0.5rem',
  },
  gridForm: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '1rem',
  },
  label: {
    display: 'block',
    marginBottom: '0.35rem',
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#1e293b',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  inputSofisticado: {
    width: '100%',
    padding: '0.75rem 0.9rem',
    borderRadius: '10px',
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    fontSize: '0.9rem',
    fontWeight: '600',
    outline: 'none',
    boxSizing: 'border-box',
  },
  botaoPrincipal: {
    width: '100%',
    marginTop: '1.5rem',
    padding: '0.9rem',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '12px',
    fontWeight: '700',
    fontSize: '0.95rem',
    cursor: 'pointer',
    boxShadow: '0 10px 15px -3px rgba(37, 99, 235, 0.3)',
  },
  rodapeCard: {
    textAlign: 'center',
    marginTop: '1.5rem',
    paddingTop: '1rem',
    borderTop: '1px solid #f1f5f9',
    fontSize: '0.875rem',
  },
  linkLogin: {
    color: '#2563eb',
    fontWeight: '700',
    textDecoration: 'none',
    marginLeft: '0.35rem',
  },
};