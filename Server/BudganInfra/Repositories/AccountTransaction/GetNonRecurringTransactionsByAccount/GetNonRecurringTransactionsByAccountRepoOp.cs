using BudganInfra.DBContext;
using BudganInfra.DBContext.Entities;
using Microsoft.EntityFrameworkCore;

namespace BudganInfra.Repositories.AccountTransaction.GetNonRecurringTransactionsByAccount
{
    internal class GetNonRecurringTransactionsByAccountRepoOp : BaseRepositoryOperationWithResultValue<List<DaoNonRecurringAccountTransaction>>, IGetNonRecurringTransactionsByAccountRepoOp
    {
        private readonly DataContext _dataContext;
        private readonly Guid _accountId;
        private readonly DateOnly _startDate;
        private readonly DateOnly _endDate;

        public GetNonRecurringTransactionsByAccountRepoOp(DataContext dataContext, Guid accountId, DateOnly startDate,
            DateOnly endDate)
        {
            this._dataContext = dataContext;
            this._accountId = accountId;
            this._startDate = startDate;
            this._endDate = endDate;
        }
        
        public async Task ExecuteAsync()
        {
            var result = await this._dataContext.AccountTransactions
                .Where(x => x.AccountId == this._accountId
                            && x.RecordType == AccountTransactionRecordType.Normal
                            && x.DateInscription >= this._startDate
                            && x.DateInscription <= this._endDate
                            && this._dataContext.AccountRecurringTransactions
                                .All(r => r.AccountId == this._accountId && r.RecurringId != x.RecurringId))
                .Select(x => new DaoNonRecurringAccountTransaction
                {
                    Id = x.Id,
                    AccountId = x.AccountId,
                    UniqueKey = x.UniqueKey,
                    RecurringId = x.RecurringId,
                    FileId = x.FileId,
                    CardNumber = x.CardNumber,
                    DateInscription = x.DateInscription,
                    Amount = x.Amount,
                    Balance = x.Balance,
                    BalanceDateOffset = x.BalanceDateOffset,
                    Description = x.Description,
                    CuratedDescription = x.CuratedDescription,
                    RecordType = x.RecordType,
                })
                .OrderBy(x => x.DateInscription)
                .ToListAsync();

            this.SetSucceeded(result);
        }

    }

    
}