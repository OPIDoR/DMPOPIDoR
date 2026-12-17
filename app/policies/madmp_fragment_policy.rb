# frozen_string_literal: true

# Security rules for madmpfragments
class MadmpFragmentPolicy < ApplicationPolicy
  def index?
    @record.plan.readable_by?(@user.id) || @user == @record.plan.owner
  end

  def show?
    @record.plan.readable_by?(@user.id) || @user == @record.plan.owner
  end

  def create?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end

  def update?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end

  def destroy?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end

  def import?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end

  def destroy_contributor?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end

  def load_fragments?
    @record.plan.readable_by?(@user.id) || @user == @record.plan.owner
  end

  def codebase_run?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end

  def codebase_project_search?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end

  def codebase_share?
    @record.plan.editable_by?(@user.id) || @user == @record.plan.owner
  end
end
