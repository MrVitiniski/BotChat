const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

const adapter = new FileSync('db.json');
const db = low(adapter);

db.defaults({ messages: [] }).write();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

const idiomasUsuarios = {};

io.on('connection', (socket) => {
  console.log('Um usuário conectou');

  socket.on('request history', () => {
    const history = db.get('messages').value();
    socket.emit('chat history', history);
  });

  socket.on('clear history', () => {
    db.set('messages', []).write();
    io.emit('history cleared'); 
    console.log('O histórico foi apagado por um usuário.');
  });
  
  socket.on('chat message', (msg) => {
    db.get('messages').push(msg).write();
    io.emit('chat message', msg);

    const texto = msg.texto.toLowerCase();
    const id = socket.id;
    let botMsg = null;

    const saudacoes = ['oi', 'olá', 'hello', 'hi', 'hey', 'eai', 'bom dia'];

    
    if (!idiomasUsuarios[id] && saudacoes.includes(texto)) {
      botMsg = { 
        nome: '🤖 Bot', 
        texto: `Olá **${msg.nome}**! Sou o assistente virtual da VN Systems. 🤖 Para começarmos, qual idioma você prefere? Digite **'PT'** para Português ou **'EN'** for English.` 
      };
    } 
    // B. Define o idioma
    else if (!idiomasUsuarios[id]) {
      if (texto === 'pt') {
        idiomasUsuarios[id] = 'pt';
        botMsg = { nome: '🤖 Bot', texto: 'Perfeito! Configurado para **Português**. 🇧🇷 Agora posso te ajudar com informações sobre este projeto, horas ou comandos. O que deseja?' };
      } else if (texto === 'en') {
        idiomasUsuarios[id] = 'en';
        botMsg = { nome: '🤖 Bot', texto: 'Awesome! Language set to **English**. 🇺🇸 I can help you with project info, current time or commands. What\'s on your mind?' };
      }
    }
    
    else {
      if (idiomasUsuarios[id] === 'pt') {
        if (texto.includes('projeto') || texto.includes('!projeto')) {
          botMsg = { 
            nome: '🤖 Bot', 
            texto: `Este é o **DevChat**, um projeto Full-Stack desenvolvido por **VN Systems**. \n\n` +
                   `🛠 **Tecnologias:** Node.js, Express, Socket.io (WebSockets) e LowDB. \n` +
                   `✅ **Destaques:** Comunicação bidirecional em tempo real, persistência de dados em JSON e interface responsiva.`
          };
        } else if (texto.includes('ajuda') || texto.includes('!ajuda')) {
          botMsg = { nome: '🤖 Bot', texto: 'Comandos disponíveis: **!projeto**, **!horas** e **!limpar**.' };
        }
      } 
      else if (idiomasUsuarios[id] === 'en') {
        if (texto.includes('project') || texto.includes('!project')) {
          botMsg = { 
            nome: '🤖 Bot', 
            texto: `This is **DevChat**, a Full-Stack project developed by **VN Systems**. \n\n` +
                   `🛠 **Stack:** Node.js, Express, Socket.io (WebSockets) and LowDB. \n` +
                   `✅ **Features:** Real-time bidirectional communication, JSON data persistence, and responsive UI.`
          };
        } else if (texto.includes('help') || texto.includes('!help')) {
          botMsg = { nome: '🤖 Bot', texto: 'Available commands: **!project**, **!time** and **!clear**.' };
        }
      }
    }

    
    if (botMsg) {
      setTimeout(() => {
        db.get('messages').push(botMsg).write();
        io.emit('chat message', botMsg);
      }, 1000);
    }
  });

  socket.on('typing', (user) => {
    socket.broadcast.emit('is typing', user);
  });

  socket.on('disconnect', () => {
    delete idiomasUsuarios[socket.id];
    console.log('Usuário desconectou');
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Servidor rodando na porta: ${PORT}`);
});
