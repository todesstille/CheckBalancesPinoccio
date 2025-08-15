const { ComputeBudgetProgram, Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, TransactionMessage, VersionedTransaction} = require('@solana/web3.js');

async function main() {
    const connection = new Connection("https://api.devnet.solana.com", "confirmed");
    const programId = new PublicKey("HXQmTh1ukVNuedALMESZ454QHFkCXEB2SwdmNvN6p9kV")
}
  
main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });