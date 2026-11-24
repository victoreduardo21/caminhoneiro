'use client';

/**
 * ============================================================================
 * PORTAL DO CAMINHONEIRO - TELA DE LOGIN (SUPORTE ROBUSTO A VEÍCULOS E SESSÃO)
 * Localização: caminhoneiro/app/page.tsx
 * Tecnologias: Next.js (App Router), React, TypeScript, CSS-in-JS Inline
 * Descrição: Formulário de login de motoristas com sanitização de CPF,
 *            armazenamento defensivo de sessão no localStorage e redirecionamento.
 * ============================================================================
 */

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const IMAGEM_FUNDO_BANNER =
  'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQyfrvxs2yRce11kl5ltlpEM7YWxSKeOtLMjjNRn_ioOA&s=10';

export default function LoginCaminhoneiroPage() {
  const router = useRouter();

  // Estados dos campos de entrada e controle de interface
  const [cpf, setCpf] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mensagemStatus, setMensagemStatus] = useState('');

  // ENDEREÇO DA API BACKEND
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  /**
   * Máscara para formatar o CPF no campo de entrada (000.000.000-00)
   */
  const handleCpfChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let valor = e.target.value.replace(/\D/g, '');

    if (valor.length > 11) {
      valor = valor.slice(0, 11);
    }

    if (valor.length > 9) {
      valor = `${valor.slice(0, 3)}.${valor.slice(3, 6)}.${valor.slice(6, 9)}-${valor.slice(9)}`;
    } else if (valor.length > 6) {
      valor = `${valor.slice(0, 3)}.${valor.slice(3, 6)}.${valor.slice(6)}`;
    } else if (valor.length > 3) {
      valor = `${valor.slice(0, 3)}.${valor.slice(3)}`;
    }

    setCpf(valor);
  };

  /**
   * Função para processar o envio do formulário de login
   */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!cpf || !senha) {
      setMensagemStatus('⚠️ Preencha o CPF e a senha para acessar.');
      return;
    }

    setCarregando(true);
    setMensagemStatus('⏳ A autenticar no servidor...');

    // Limpa pontos e traços do CPF para enviar apenas dígitos numéricos
    const cpfLimpo = cpf.replace(/\D/g, '');

    try {
      const baseUrl = apiUrl.replace(/\/$/, '');
      const endpoint = `${baseUrl}/caminhoneiros/login`;

      const resposta = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ cpf: cpfLimpo, senha }),
      });

      const resultado = await resposta.json();

      if (!resposta.ok || !resultado.sucesso) {
        throw new Error(resultado.mensagem || 'CPF ou senha incorretos.');
      }

      // Extração flexível e defensiva dos dados do motorista vindos da API
      const dadosBrutos = resultado.motorista || resultado.dados || resultado.dado || {};

      // Mapeamento das placas
      let listaPlacas: string[] = [];
      if (Array.isArray(dadosBrutos.placas) && dadosBrutos.placas.length > 0) {
        listaPlacas = dadosBrutos.placas;
      } else if (dadosBrutos.placa) {
        listaPlacas = [dadosBrutos.placa];
      }

      // Mapeamento dos veículos com PIX
      let listaVeiculos = Array.isArray(dadosBrutos.veiculos) ? dadosBrutos.veiculos : [];
      if (listaVeiculos.length === 0 && listaPlacas.length > 0) {
        listaVeiculos = listaPlacas.map((p) => ({
          placa: p,
          chavePix: dadosBrutos.pix || '',
        }));
      }

      // Estrutura normalizada do objeto de sessão
      const objetoSessao = {
        id: dadosBrutos.id || dadosBrutos._id || '',
        nome: dadosBrutos.nome || 'Motorista',
        cpf: dadosBrutos.cpf || cpfLimpo,
        pix: dadosBrutos.pix || '',
        placa: listaPlacas[0] || '',
        placas: listaPlacas,
        veiculos: listaVeiculos,
      };

      // Gravação segura de tokens e sessão no localStorage
      const token = resultado.token || resultado.token_motorista || 'token_sessao_motorista';
      localStorage.setItem('token_motorista', token);
      localStorage.setItem('tokenCaminhoneiro', token);
      localStorage.setItem('token', token);
      localStorage.setItem('motorista', JSON.stringify(objetoSessao));

      setMensagemStatus('🎉 Acesso permitido! A redirecionar...');

      setTimeout(() => {
        router.push('/minutas');
      }, 800);
    } catch (erro: any) {
      console.error('❌ Erro no login:', erro);

      if (erro.message === 'Failed to fetch') {
        setMensagemStatus(`❌ Não foi possível conectar ao servidor (${apiUrl}). Verifique sua conexão com a internet ou status do servidor.`);
      } else {
        setMensagemStatus(`❌ ${erro.message}`);
      }
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div style={estilos.containerGeral}>
      <div style={estilos.cardElevado}>

        {/* Cabeçalho do Card */}
        <div style={estilos.cabecalho}>
          <div style={estilos.badgePortal}>PORTAL DO MOTORISTA</div>
          <h1 style={estilos.tituloModal}>Aceda à sua Conta</h1>
          <p style={estilos.subtituloModal}>
            Consulte as suas minutas e extratos de frete em tempo real
          </p>
        </div>

        {/* Mensagem de Alerta/Status */}
        {mensagemStatus && (
          <div style={{
            ...estilos.caixaStatus,
            backgroundColor: mensagemStatus.includes('❌')
              ? 'rgba(127, 29, 29, 0.72)'
              : mensagemStatus.includes('🎉')
                ? 'rgba(6, 78, 59, 0.78)'
                : 'rgba(19, 78, 74, 0.75)',
            color: '#ffffff',
            borderColor: mensagemStatus.includes('❌')
              ? 'rgba(248, 113, 113, 0.6)'
              : mensagemStatus.includes('🎉')
                ? 'rgba(52, 211, 153, 0.65)'
                : 'rgba(94, 234, 212, 0.6)',
          }}>
            {mensagemStatus}
          </div>
        )}

        {/* Formulário de Autenticação */}
        <form onSubmit={handleLogin} style={{ marginTop: '1.5rem' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={estilos.label}>CPF *</label>
            <input
              type="text"
              required
              maxLength={14}
              placeholder="000.000.000-00"
              value={cpf}
              onChange={handleCpfChange}
              style={estilos.inputSofisticado}
            />
          </div>

          <div style={{ marginBottom: '1.75rem' }}>
            <div style={estilos.caixaLabelSenha}>
              <label style={estilos.label}>Senha *</label>
              <Link href="/recuperar-senha" style={estilos.linkEsqueciSenha}>
                Esqueci-me da senha
              </Link>
            </div>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              style={estilos.inputSofisticado}
            />
          </div>

          <button type="submit" disabled={carregando} style={estilos.botaoPrincipal}>
            {carregando ? '⏳ A autenticar...' : 'Entrar no Portal →'}
          </button>
        </form>

        {/* Rodapé do Card */}
        <div style={estilos.rodapeCard}>
          <span style={{ color: '#cbd5e1' }}>Ainda não tem cadastro? </span>
          <Link href="/cadastro" style={estilos.linkRegistro}>
            Criar conta agora
          </Link>
        </div>

      </div>
    </div>
  );
}

// Estilos inline do componente
const estilos: { [key: string]: React.CSSProperties } = {
  containerGeral: {
    minHeight: '100vh',
    width: '100vw',
    backgroundColor: '#042f2e',
    backgroundImage: `linear-gradient(135deg, rgba(4, 47, 46, 0.56) 0%, rgba(15, 23, 42, 0.52) 100%), url("${IMAGEM_FUNDO_BANNER}")`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1.5rem',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  cardElevado: {
    background: 'linear-gradient(155deg, rgba(16, 185, 129, 0.24) 0%, rgba(4, 47, 46, 0.62) 55%, rgba(13, 148, 136, 0.28) 100%)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    border: '1.5px solid rgba(110, 231, 183, 0.55)',
    padding: '3rem 2.5rem',
    borderRadius: '24px',
    maxWidth: '440px',
    width: '100%',
    boxShadow: '0 0 35px rgba(16, 185, 129, 0.22), inset 0 1px 1px rgba(209, 250, 229, 0.35)',
  },
  cabecalho: { textAlign: 'center' },
  badgePortal: {
    display: 'inline-block',
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    border: '1px solid rgba(110, 231, 183, 0.45)',
    color: '#a7f3d0',
    fontSize: '0.7rem',
    fontWeight: '800',
    padding: '0.35rem 0.85rem',
    borderRadius: '20px',
    marginBottom: '1rem',
  },
  tituloModal: { margin: 0, fontSize: '1.75rem', fontWeight: '800', color: '#ffffff' },
  subtituloModal: { margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: '#d1fae5' },
  caixaStatus: {
    padding: '0.85rem',
    borderRadius: '10px',
    fontSize: '0.85rem',
    fontWeight: '600',
    marginTop: '1.25rem',
    textAlign: 'center',
    border: '1px solid',
  },
  label: {
    display: 'block',
    fontSize: '0.825rem',
    fontWeight: '700',
    color: '#ecfdf5',
    textTransform: 'uppercase',
  },
  caixaLabelSenha: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '0.4rem',
  },
  linkEsqueciSenha: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#6ee7b7',
    textDecoration: 'none',
  },
  inputSofisticado: {
    width: '100%',
    padding: '0.85rem 1rem',
    borderRadius: '12px',
    border: '1px solid rgba(110, 231, 183, 0.35)',
    backgroundColor: 'rgba(4, 47, 46, 0.52)',
    color: '#ffffff',
    fontSize: '0.95rem',
    fontWeight: '600',
    outline: 'none',
    boxSizing: 'border-box',
  },
  botaoPrincipal: {
    width: '100%',
    padding: '0.9rem',
    background: 'linear-gradient(90deg, #059669 0%, #10b981 50%, #0d9488 100%)',
    color: '#ffffff',
    border: '1px solid rgba(167, 243, 208, 0.5)',
    borderRadius: '12px',
    fontWeight: '700',
    fontSize: '0.95rem',
    cursor: 'pointer',
    boxShadow: '0 8px 20px rgba(16, 185, 129, 0.32)',
  },
  rodapeCard: {
    textAlign: 'center',
    marginTop: '2rem',
    paddingTop: '1.25rem',
    borderTop: '1px solid rgba(110, 231, 183, 0.25)',
    fontSize: '0.875rem',
  },
  linkRegistro: {
    color: '#6ee7b7',
    fontWeight: '700',
    textDecoration: 'none',
    marginLeft: '0.35rem',
  },
};