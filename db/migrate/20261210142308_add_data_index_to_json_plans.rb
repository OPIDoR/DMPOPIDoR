class AddDataIndexToJsonPlans < ActiveRecord::Migration[8.1]
  disable_ddl_transaction!
  
  def change
    add_index :json_plans, :data, using: :gin, opclass: :jsonb_path_ops, algorithm: :concurrently
  end
end
