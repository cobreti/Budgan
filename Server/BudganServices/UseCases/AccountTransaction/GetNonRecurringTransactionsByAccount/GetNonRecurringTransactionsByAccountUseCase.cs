using System.Globalization;
using BudganInfra.Repositories.AccountTransaction;

namespace BudganServices.UseCases.AccountTransaction.GetNonRecurringTransactionsByAccount
{
    public class GetNonRecurringTransactionsByAccountUseCase : 
        BaseUseCaseWithResultValue<List<BOGetNonRecurringAccountTransaction>>, 
        IGetNonRecurringTransactionsByAccountUseCase
    {
        private readonly IAccountTransactionRepository _accountTransactionsRepository;
        private readonly Guid _accountId;
        private DateOnly _startDate;
        private DateOnly _endDate;

        public GetNonRecurringTransactionsByAccountUseCase(
            IAccountTransactionRepository accountTransactionsRepository,
            Guid accountId,
            DateOnly startDate,
            DateOnly endDate)
        {
            this._accountTransactionsRepository = accountTransactionsRepository;
            this._accountId = accountId;
            this._startDate = startDate;
            this._endDate = endDate;
        }


        public async Task ExecuteAsync()
        {
            var repoOp =
                this._accountTransactionsRepository.GetNonRecurringTransactionsByAccountRepoOperation(this._accountId,
                    this._startDate, this._endDate);

            await repoOp.ExecuteAsync();

            var result = repoOp.ResultValue
                .Select(x => new BOGetNonRecurringAccountTransaction
                {
                    Id = x.Id.ToString(),
                    AccountId = x.AccountId,
                    FileId = x.FileId,
                    CardNumber = x.CardNumber,
                    DateInscriptionAsString = x.DateInscription.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    Amount = x.Amount,
                    Balance = x.Balance,
                    BalanceDateOffset = x.BalanceDateOffset,
                    Description = x.Description,
                    CuratedDescription = x.CuratedDescription,
                    UniqueKey = x.UniqueKey,
                    RecurringId = x.RecurringId,
                    RecordType = AccountTransactionRecordTypeConverter.FromDao(x.RecordType),
                })
                .ToList();

            this.SetSucceeded(result);
        }
    }
}