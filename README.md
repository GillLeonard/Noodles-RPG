# Noodles RPG

A blockchain-based RPG game that combines traditional role-playing gameplay with Web3 technology, featuring NFT assets, token economy, and play-to-earn mechanics.

## Features

- **Character System**: Create and upgrade characters with blockchain-based progression
- **NFT Assets**: Tradeable equipment, pets, land, and rare items as NFTs
- **Combat System**: PvE dungeons and PvP battles with on-chain results
- **Token Economy**: Dual-token model with utility and governance tokens
- **Social Features**: Guilds, community features, and collaborative gameplay
- **DAO Governance**: Community-driven development and decision making

## Technology Stack

- **Backend**: Node.js with Express for API services
- **Database**: MongoDB for game data indexing
- **Blockchain**: EVM-compatible chains with low gas fees
- **Smart Contracts**: Solidity for NFT minting, trading, and token economy
- **Storage**: IPFS/Arweave for game assets
- **Testing**: Jest for comprehensive test coverage

## Getting Started

### Prerequisites

- Node.js 18.0.0 or higher
- MongoDB
- Redis (optional)
- Web3 wallet (MetaMask, WalletConnect)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/GillLeonard/Noodles-RPG.git
cd Noodles-RPG
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp env.example .env
# Edit .env with your configuration
```

4. Start the development server:
```bash
npm run dev
```

5. Run tests:
```bash
npm test
```

## API Documentation

The API provides comprehensive endpoints for:

- **Characters**: Character creation, management, and progression
- **NFTs**: Asset minting, trading, and marketplace operations
- **Battles**: Combat system, dungeons, and PvP battles
- **Tokens**: Token economy, staking, and governance
- **Social**: Guilds, friendships, and community features

See [API Documentation](docs/api/README.md) for detailed endpoint information.

## Project Structure

```
src/
├── controllers/     # API controllers
├── models/         # Database models
├── services/       # Business logic services
├── middleware/     # Express middleware
├── routes/         # API routes
├── utils/          # Utility functions
├── tests/          # Test files
└── index.js        # Main application file

docs/
├── api/            # API documentation
├── contracts/      # Smart contract documentation
└── guides/         # User guides
```

## Core Systems

### Character System
- Create and customize characters with different classes
- Attribute management and level progression
- Equipment system with NFT integration
- Skill trees and character development

### NFT Asset System
- Mint equipment, pets, and land as NFTs
- Marketplace for trading assets
- Enhancement and repair mechanics
- Rarity system with different tiers

### Combat System
- Turn-based combat mechanics
- PvE dungeons with multiple difficulty levels
- PvP battles and tournaments
- Real-time battle logging and results

### Token Economy
- Dual-token model (utility and governance)
- Staking mechanisms with rewards
- Token burning for deflationary pressure
- Governance voting system

### Social Features
- Guild creation and management
- Friend system with requests and blocking
- Player search and recommendations
- Community events and activities

## Testing

The project includes comprehensive test coverage:

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- character.test.js
```

## Development

### Code Style
- ESLint for code linting
- Prettier for code formatting
- Consistent naming conventions
- Comprehensive error handling

### Git Workflow
- Feature branches for new development
- Clear commit messages with conventional format
- Pull request reviews before merging
- Automated testing on all commits

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Add tests for new functionality
5. Run the test suite (`npm test`)
6. Commit your changes (`git commit -m 'feat: add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Roadmap

- [x] Project initialization and setup
- [x] Character system implementation
- [x] NFT asset system
- [x] Combat and dungeon system
- [x] Token economy implementation
- [x] Social and guild features
- [x] Comprehensive testing suite
- [x] API documentation
- [ ] Frontend client development
- [ ] Smart contract deployment
- [ ] Mobile app development
- [ ] Advanced gameplay features
- [ ] Community events and tournaments
